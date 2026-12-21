import { getOutOfScopeMessage, retrieveKnowledge } from '@/citizen/ai/knowledgeBase';
import { CATEGORY_MAP } from '@/demo/departments';
import type { Complaint, SupportedLanguageCode } from '@/types';

export interface AssistantChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  actionRoute?: string;
  actionLabel?: string;
  source?: 'gemini' | 'rag-fallback' | 'error';
  createdAt: string;
}

export interface AssistantReplyResult {
  text: string;
  source: 'gemini' | 'rag-fallback';
  actionRoute?: string;
  actionLabel?: string;
  errorNote?: string;
}

function buildComplaintContext(query: string, complaints: Complaint[]): { text: string; matched?: Complaint } {
  const q = query.trim();
  const idMatch = q.match(/JS-\d{3,6}/i);
  const matched = idMatch
    ? complaints.find((c) => c.id.toLowerCase() === idMatch[0].toLowerCase())
    : undefined;

  if (matched) {
    return {
      matched,
      text: [
        `Matched Complaint: ${matched.id}`,
        `Title: ${matched.title}`,
        `Category: ${CATEGORY_MAP[matched.category]?.shortLabel ?? matched.category}`,
        `Status: ${matched.status}`,
        `Priority: ${matched.priority}`,
        `Location: ${matched.location.villageOrWard}, ${matched.location.district}`,
        `Updated: ${matched.updatedAt.slice(0, 10)}`,
      ].join(' | '),
    };
  }

  if (complaints.length === 0) {
    return { text: 'This citizen currently has 0 submitted complaints.' };
  }

  const recent = complaints.slice(0, 3).map(
    (c) => `${c.id} (${CATEGORY_MAP[c.category]?.shortLabel ?? c.category}, ${c.status}, ${c.location.district})`,
  );
  return {
    text: `Citizen has ${complaints.length} complaints. Most recent: ${recent.join('; ')}.`,
  };
}

function looksLikeComplaintQuery(query: string): boolean {
  return /JS-\d{3,6}|my complaint|latest complaint|status|track|నా ఫిర్యాదు|స్థితి|मेरी शिकायत|स्टेटस|स्थिति/i.test(query);
}

/**
 * Queries the server-side Gemini RAG proxy (/api/assistant) after retrieving local
 * JANASEVA AI knowledge base documents. Falls back cleanly to non-generative
 * local RAG retrieval if the AI endpoint is unavailable.
 */
export async function askJanasevaAssistant({
  query,
  language,
  complaints,
  history,
  signal,
}: {
  query: string;
  language: SupportedLanguageCode;
  complaints: Complaint[];
  history: AssistantChatMessage[];
  signal?: AbortSignal;
}): Promise<AssistantReplyResult> {
  const { docs, score } = retrieveKnowledge(query, 2);
  const { text: complaintContext, matched } = buildComplaintContext(query, complaints);
  const isComplaintQ = looksLikeComplaintQuery(query);
  const primaryDoc = docs[0];

  const actionRoute = matched
    ? `/citizen/track/${matched.id}`
    : isComplaintQ && complaints[0]
      ? `/citizen/track/${complaints[0].id}`
      : primaryDoc?.route;

  const actionLabel = matched
    ? `Track ${matched.id}`
    : isComplaintQ && complaints[0]
      ? `Track ${complaints[0].id}`
      : primaryDoc?.actionLabel?.[language] ?? primaryDoc?.actionLabel?.en;

  // Send only relevant RAG docs to minimize prompt size and improve latency
  const relevantDocs = score >= 1 ? docs : [];
  const ragContext = relevantDocs
    .map((d, i) => `[${i + 1}] ${d.topic}: ${d.content[language] ?? d.content.en}`)
    .join('\n');

  try {
    const res = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        query,
        language,
        ragContext,
        complaintContext,
        // Keep history concise for faster responses and lower token usage
        history: history.slice(-4).map((m) => ({
          sender: m.sender,
          text: m.text.slice(0, 320),
        })),
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as { text?: string; source?: string };
    if (!data.text) throw new Error('Empty AI response');

    return {
      text: data.text.trim(),
      source: 'gemini',
      actionRoute,
      actionLabel,
    };
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }

    // Honest non-generative local knowledge retrieval fallback
    if (matched) {
      const msg =
        language === 'te'
          ? `మీ ఫిర్యాదు ${matched.id} (${CATEGORY_MAP[matched.category]?.shortLabel ?? matched.category}) ప్రస్తుతం ${matched.status} స్థితిలో ఉంది. (స్థానిక సహాయ సారాంశం)`
          : language === 'hi'
            ? `आपकी शिकायत ${matched.id} (${CATEGORY_MAP[matched.category]?.shortLabel ?? matched.category}) वर्तमान में ${matched.status} स्थिति में है। (स्थानीय ज्ञान आधार)`
            : `Your complaint ${matched.id} (${CATEGORY_MAP[matched.category]?.shortLabel ?? matched.category}) is currently ${matched.status}. (Local knowledge fallback — AI service unavailable.)`;
      return {
        text: msg,
        source: 'rag-fallback',
        actionRoute: `/citizen/track/${matched.id}`,
        actionLabel: `Track ${matched.id}`,
      };
    }

    if (isComplaintQ && complaints.length > 0 && /latest|status|స్థితి|स्थिति/i.test(query)) {
      const latest = complaints[0];
      const msg =
        language === 'te'
          ? `మీ తాజా ఫిర్యాదు ${latest.id} (${CATEGORY_MAP[latest.category]?.shortLabel ?? latest.category}) ప్రస్తుతం ${latest.status} స్థితిలో ఉంది.`
          : language === 'hi'
            ? `आपकी नवीनतम शिकायत ${latest.id} (${CATEGORY_MAP[latest.category]?.shortLabel ?? latest.category}) वर्तमान में ${latest.status} स्थिति में है।`
            : `Your latest complaint ${latest.id} (${CATEGORY_MAP[latest.category]?.shortLabel ?? latest.category}) is currently ${latest.status}.`;
      return {
        text: msg,
        source: 'rag-fallback',
        actionRoute: `/citizen/track/${latest.id}`,
        actionLabel: `Track ${latest.id}`,
      };
    }

    if (score >= 1.5 && primaryDoc) {
      const note =
        language === 'te'
          ? ' (స్థానిక సమాచారం — లైవ్ AI తాత్కాలికంగా అందుబాటులో లేదు)'
          : language === 'hi'
            ? ' (स्थानीय जानकारी — लाइव AI अभी उपलब्ध नहीं है)'
            : ' (Local knowledge base — live AI endpoint currently unavailable.)';
      return {
        text: `${primaryDoc.content[language] ?? primaryDoc.content.en}${note}`,
        source: 'rag-fallback',
        actionRoute,
        actionLabel,
      };
    }

    return {
      text: getOutOfScopeMessage(language),
      source: 'rag-fallback',
    };
  }
}
