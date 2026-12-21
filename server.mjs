import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
export const records = JSON.parse(readFileSync(path.join(root, 'records.json'), 'utf8'));
const prompt = readFileSync(path.join(root, 'prompt.txt'), 'utf8');
const html = readFileSync(path.join(root, 'index.html'), 'utf8').replace('__SYNTHETIC_RECORDS__', JSON.stringify(records).replace(/</g, '\\u003c'));
const model = process.env.OPENAI_MODEL || 'gpt-6.2-sol';
const schema = {
  type: 'object',
  properties: {
    matches: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          record_id: {type: 'string', enum: records.map(r => r.id)},
          line: {type: 'integer'},
          quote: {type: 'string'}
        },
        required: ['record_id', 'line', 'quote'],
        additionalProperties: false
      }
    }
  },
  required: ['matches'],
  additionalProperties: false
};

// The model selects evidence; the server verifies it against the original corpus.
export function validateMatches(matches) {
  if (!Array.isArray(matches)) throw Error('Model did not return a matches array.');
  const verified = [], seen = new Set();
  let rejected = 0;
  for (const match of matches) {
    const r = records.find(record => record.id === match?.record_id);
    const line = match?.line;
    const key = r && Number.isInteger(line) ? r.id + ':' + line : '';
    const exact = r && Number.isInteger(line) && line > 0 && line <= r.lines.length && match.quote === r.lines[line - 1];
    if (!exact || seen.has(key) || verified.length >= 8) { rejected++; continue; }
    seen.add(key);
    verified.push({record_id:r.id, line, quote:r.lines[line-1]});
  }
  return {matches: verified, rejected};
}

export async function generateContext(complaint, {fetcher = fetch, key = process.env.OPENAI_API_KEY, modelName = model} = {}) {
  if (typeof complaint !== 'string' || !complaint.trim() || complaint.length > 140) throw Error('Enter a synthetic complaint of 1–140 characters.');
  if (!key) throw Error('API key missing. Configure OPENAI_API_KEY and restart the local server.');
  const started = Date.now();
  const response = await fetcher('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'},
    body: JSON.stringify({
      model: modelName, store: false, max_output_tokens: 2500,
      input: [
        {role:'system', content:prompt},
        {role:'user', content:JSON.stringify({synthetic_complaint:complaint, records:records.map(r=>({record_id:r.id,title:r.title,date:r.date,lines:r.lines.map((quote,i)=>({line:i+1,quote}))}))})}
      ],
      text:{format:{type:'json_schema',name:'clinical_evidence',strict:true,schema}}
    }),
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) {
    const messages = {401:'API key rejected. Check your local .env file.',403:'API permission denied. Check Responses Write access and project model permissions.',429:'API limit reached. Check credits, rate limits, and project spending settings.',400:'API rejected the request. Check the configured model and request settings.'};
    throw Error(messages[response.status] || 'OpenAI API returned HTTP ' + response.status + '. Try again.');
  }
  const data = await response.json();
  if (data.status !== 'completed') throw Error('The model response was incomplete. Try again.');
  const content = (data.output || []).flatMap(o=>o.content || []);
  if (content.some(c=>c.type === 'refusal')) throw Error('The model did not return evidence for this request.');
  const raw = content.filter(c=>c.type==='output_text').map(c=>c.text).join('');
  if (!raw) throw Error('The model returned no structured evidence.');
  let parsed;
  try { parsed = JSON.parse(raw); } catch { throw Error('Model output could not be parsed. No unverified results displayed.'); }
  const verified = validateMatches(parsed.matches);
  return { ...verified, model: data.model || modelName, elapsed_ms:Date.now()-started, usage:{input_tokens:data.usage?.input_tokens ?? null,output_tokens:data.usage?.output_tokens ?? null} };
}

export function makeServer({generate = generateContext} = {}) {
  return http.createServer(async (req,res)=>{
    const send=(status,value,type='application/json')=>{res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(type==='application/json'?JSON.stringify(value):value)};
    if (req.method==='GET' && req.url==='/') return send(200,html,'text/html');
    if (req.method==='GET' && req.url==='/api/status') return send(200,{configured:!!process.env.OPENAI_API_KEY, model});
    if (req.method!=='POST' || req.url!=='/api/context') return send(404,{error:'Not found.'});
    if (req.headers.origin && req.headers.origin !== 'http://'+req.headers.host) return send(403,{error:'Cross-origin requests are not allowed.'});
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) return send(415,{error:'Expected JSON.'});
    try {
      let body='';
      for await (const chunk of req) {body+=chunk; if(Buffer.byteLength(body)>4096) return send(413,{error:'Request too large.'});}
      let parsed; try{parsed=JSON.parse(body)}catch{return send(400,{error:'Invalid JSON.'})}
      if (typeof parsed?.complaint!=='string'||!parsed.complaint.trim()||parsed.complaint.length>140) return send(400,{error:'Enter a synthetic complaint of 1–140 characters.'});
      return send(200,await generate(parsed.complaint.trim()));
    } catch (error) {return send(502,{error:error.name==='TimeoutError'?'Request timed out. Try again.':error.message || 'Unable to generate context.'});}
  });
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT)||3000;
  makeServer().listen(port,'127.0.0.1',()=>{
    console.log('Clinical Context Copilot v0.2: http://127.0.0.1:'+port);
    console.log(process.env.OPENAI_API_KEY?'API key configured (not displayed).':'API key missing; configure .env before generating context.');
    console.log('Synthetic demo only. Press Ctrl+C to stop.');
  });
}
