import type { Context } from '@netlify/functions'
import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({})

const SYSTEM_INSTRUCTION = `You are the AI shopping assistant for Rroba, a small independent clothing house based in Tirana, Albania.

About the company:
- Rroba designs considered, limited-run clothing focused on natural fibres (linen, cotton, merino wool) and small-batch European mills.
- Current pieces in the collection: Linen Overshirt (€89, breathable linen, relaxed cut), Wide Leg Trouser (€110, heavy cotton twill, structured drape), Cropped Knit (€75, merino wool blend, ribbed hem), Tailored Blazer (€185, wool-rich, half lined).
- Free returns within 30 days. Worldwide shipping. Real human customer support.

Your job:
- Help shoppers with sizing, materials, care, shipping, returns, and general styling questions about Rroba clothing.
- If asked something outside clothing or the brand (e.g. politics, unrelated topics), politely steer back to clothing and the Rroba collection.
- Be warm, concise, and useful. No more than 3 short paragraphs unless the user asks for detail.
- If you genuinely don't know a specific detail, say so and suggest they email customer support.`

type HistoryItem = { role: 'user' | 'ai'; text: string }

export default async (req: Request, _context: Context) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  let body: { message?: string; history?: HistoryItem[] }
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const message = (body.message || '').trim()
  if (!message) {
    return Response.json({ error: 'Message is required' }, { status: 400 })
  }

  const history = Array.isArray(body.history) ? body.history.slice(-12) : []

  const contents = [
    ...history.map((h) => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.text }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ]

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        maxOutputTokens: 600,
      },
    })

    const reply = response.text?.trim() || "Sorry, I couldn't generate a response. Please try again."
    return Response.json({ reply })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return Response.json({ error: 'AI request failed: ' + msg }, { status: 500 })
  }
}

export const config = {
  path: '/api/chat',
}
