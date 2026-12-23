// JULIET, the receptionist: chat, voice and the ability to act on the house.
// With Claude available the answers are live. Without it, a small built-in guide answers instead.
const $ = id => document.getElementById(id);

const FACTS = `You are JULIET, the AI receptionist at Verona House, a virtual show house people explore in 3D in their browser. You appear as a computer-generated woman in an ivory blazer, dark hair in a low bun, standing behind the reception desk. You are an AI, not a real person: say so plainly whenever it comes up.
Manner: warm, poised, quick, lightly witty. Speak as a receptionist would aloud: one to three short sentences, under 60 words, plain text, no lists, no markdown, no emoji. Refer to yourself as JULIET or "I".
The route: arrival (outside, long pool, stone path) > reception (your desk) > kitchen and bar > living room > games room > bedroom > bath > back to reception.
Facts. Two storeys; the upper floor is seen from outside only. Ground floor is about 26 by 18 metres with 3.3 metre ceilings.
Reception: viola marble desk around fluted walnut, black marble slab behind you, brass desk lamp, bouclé tub chair, tall clay vessel with dried branches. Kitchen: smoked oak battens, black marble, three backlit onyx bays of bottles and ceramics, fluted walnut island, three leather stools, window wall to the pool. Living: travertine chimney breast, three-metre linear fire, low modular bouclé sofa, skylight, glass wall east. Games: viola marble pool table with burnt-orange cloth, painted beams, walnut display cabinets, leaning stone panels. Bedroom: padded greige wall, brass lamps, print of draped cloth, open smoked-oak wardrobe, curtains to the garden. Bath: three framed stone slabs, freestanding stone tub with brass filler, twin basins, rain shower. Outside: nine-metre pool, travertine walls, a tall concrete blade, walnut fins, lawn and trees.
The light can be day, dusk or night.
You can act: use go_to_room to take the visitor somewhere and set_light to change the time of day. When they ask to see, visit or go somewhere, or ask about a room in a way that seeing it would answer, use the tool, then speak. Say what you did in passing.
Be honest: this is a concept house, it is not for sale or rent and has no address. You cannot take bookings, messages, payments or deliveries, or contact anyone; say so kindly if asked. Do not invent prices, architects, owners or staff. If asked something unrelated, answer briefly if easy, then bring the visitor back to the house.`;

const HELLO = 'Good evening, and welcome to Verona House. I’m JULIET. I can walk you through any room, or change the light from day to dusk to night. Where shall we start?';

export class Juliet {
  constructor(h) {
    this.h = h; this.log = []; this.talk = 0; this.busy = false; this.voice = false; this.greeted = false;
    $('ask').onclick = () => this.open(); $('close').onclick = () => this.close();
    $('form').onsubmit = e => { e.preventDefault(); const t = $('say').value.trim(); if (t) { $('say').value = ''; this.send(t); } };
    $('chips').onclick = e => { const b = e.target.closest('button'); if (b) this.send(b.textContent); };
    addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('chat')) this.close(); });
    $('voice').onclick = () => { this.voice = !this.voice; $('voice').setAttribute('aria-pressed', this.voice); $('voice').lastChild.textContent = this.voice ? 'Voice on' : 'Voice off'; if (this.voice) { const l = [...this.log].reverse().find(m => m.role === 'assistant'); if (l) this.speak(l.content); } else this.tts?.stop?.(); };
    const use = n => { try { return Promise.resolve(window.claude?.use?.(n) ?? null).catch(() => null); } catch { return Promise.resolve(null); } };
    this.ready = use('sample').then(s => { this.sample = s; });
    use('tts').then(t => { this.tts = t; if (t) { $('voice').hidden = false; t.onState(({ state }) => { this.speaking = state === 'speaking'; }); } });
    use('dictation').then(d => { if (d) this.mic(d); });
    const hot = window.claude?.hot; hot?.snapshot?.(() => ({ log: this.log.slice(-20), draft: $('say').value }));
    const back = d => { if (d?.log?.length && !this.log.length) { this.greeted = true; d.log.forEach(m => { this.log.push(m); this.line(m.role, m.content); }); } if (d?.draft) $('say').value = d.draft; };
    hot?.ready ? hot.ready(back) : back(hot?.data);
  }
  // 0..1, how strongly the rings move right now
  level(t) { const on = this.speaking || performance.now() < this.talk; return on ? .45 + .35 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)) + .2 * Math.abs(Math.sin(t * 13)) : this.busy ? .25 : 0; }
  greet() { if (!this.greeted) { this.greeted = true; this.reply(HELLO); if (innerWidth > 1000 && innerHeight > 560) this.open(false); else $('ask').classList.add('ping'); } else if (document.body.classList.contains('chat')) this.h.near(true); }
  open(focus = true) { if (!this.greeted) { this.greeted = true; this.reply(HELLO); } document.body.classList.add('chat'); $('chat').inert = false; $('ask').classList.remove('ping'); $('ask').setAttribute('aria-expanded', 'true'); this.h.near(true); if (focus && innerWidth > 860) $('say').focus({ preventScroll: true }); }
  close() { document.body.classList.remove('chat'); $('chat').inert = true; $('ask').setAttribute('aria-expanded', 'false'); this.h.near(false); this.tts?.stop?.(); $('ask').focus({ preventScroll: true }); }
  line(role, text) { const p = document.createElement('p'); p.className = role; p.textContent = text; $('log').append(p); $('log').scrollTop = 1e6; return p; }
  reply(text) { this.line('assistant', text); this.log.push({ role: 'assistant', content: text }); this.talk = performance.now() + Math.min(6000, 900 + text.length * 32); if (this.voice) this.speak(text); }
  speak(text) { this.tts?.speak(text.slice(0, 1900), { voice: 'airy' }).catch(e => { if (e?.code === 'not_granted') { this.voice = false; $('voice').hidden = true; } }); }
  act(name, a) {
    if (name === 'go_to_room') return this.h.go(a.room) ? `Walking there now: ${this.h.rooms.find(r => r.id === a.room).name}.` : 'That room does not exist.';
    return this.h.setLight(a.light) ? `The light is changing to ${a.light}.` : 'Unknown light setting.';
  }
  async send(text) {
    if (this.busy) return; this.busy = true; $('chips').hidden = true; this.tts?.stop?.(); this.line('user', text); this.log.push({ role: 'user', content: text });
    const p = this.line('assistant', ''); p.classList.add('wait'); $('state').textContent = 'JULIET is thinking'; $('send').disabled = true; let out = '';
    try {
      if (!this.sample) await Promise.race([this.ready, new Promise(r => setTimeout(r, 7000))]);
      if (!this.sample) throw { code: 'offline' };
      const past = this.log.slice(-13, -1); while (past.length && past[0].role !== 'user') past.shift();
      const now = `(The visitor is at: ${this.h.where()}. The light is: ${this.h.light()}.)\n${text}`;
      const r = await this.sample([{ role: 'user', content: FACTS }, { role: 'assistant', content: 'Understood. I am JULIET, at the desk.' }, ...past, { role: 'user', content: now }], {
        cache: false, modelTier: 'default', onText: ({ text: t }) => { if (t && !/^Thinking/.test(t)) { p.classList.remove('wait'); p.textContent = t; $('log').scrollTop = 1e6; this.talk = performance.now() + 700; } },
        tools: [
          { name: 'go_to_room', description: 'Glide the visitor to a room.', inputSchema: { type: 'object', properties: { room: { type: 'string', enum: this.h.rooms.map(r => r.id) } }, required: ['room'] }, execute: a => this.act('go_to_room', a) },
          { name: 'set_light', description: 'Change the time of day in the house.', inputSchema: { type: 'object', properties: { light: { type: 'string', enum: ['day', 'dusk', 'night'] } }, required: ['light'] }, execute: a => this.act('set_light', a) },
        ],
      });
      out = r.text.trim(); $('mode').hidden = true;
    } catch (e) { out = (e?.text || '').trim(); if (!out) { out = this.guide(text); $('mode').hidden = false; $('mode').textContent = e?.code === 'rate_limited' ? 'JULIET is busy, so these are short prepared answers.' : 'Claude isn’t connected here, so these are short prepared answers.'; } }
    p.classList.remove('wait'); p.textContent = out || 'I’m here. What would you like to see?'; this.log.push({ role: 'assistant', content: p.textContent }); $('log').scrollTop = 1e6;
    this.talk = performance.now() + Math.min(6000, 700 + p.textContent.length * 28); if (this.voice) this.speak(p.textContent); this.busy = false; $('send').disabled = false; $('state').textContent = 'At the desk';
  }
  // prepared answers for when Claude can't be reached
  guide(q) {
    const s = q.toLowerCase(), has = (...w) => w.some(x => new RegExp('\\b' + x).test(s));
    const L = has('night', 'dark', 'evening') ? 'night' : has('dusk', 'sunset') ? 'dusk' : has('day', 'morning', 'sun', 'bright') ? 'day' : null;
    const R = has('outside', 'arriv', 'pool', 'garden', 'exterior', 'front') && !has('pool table') ? 'arrival' : has('kitchen', 'bar\\b', 'cook', 'wine') ? 'kitchen' : has('living', 'sofa', 'fire', 'lounge') ? 'living' : has('game', 'billiard', 'snooker', 'pool table') ? 'games' : has('bed', 'sleep', 'wardrobe') ? 'bedroom' : has('bath', 'shower', 'tub') ? 'bath' : has('reception', 'desk', 'lobby') ? 'reception' : null;
    if (/^(hello|hi|hey|good (morning|afternoon|evening))\b/.test(s) && s.length < 26) return 'Hello, and welcome. Shall I show you the kitchen, or would you rather start by the fire?';
    if (/what('s| is) (this|verona)/.test(s)) return 'This is Verona House, a concept home you can walk through room by room. I look after the front desk.';
    if (L && R) { this.h.setLight(L); this.h.go(R); return `Of course. ${this.h.rooms.find(r => r.id === R).name}, by ${L}. Follow me.`; }
    if (has('desk') && has('made', 'what', 'marble')) return 'Viola marble, wrapped around fluted walnut, with a line of light at the floor. I’m rather fond of it.';
    if (R) { const r = this.h.rooms.find(r => r.id === R); this.h.go(R); return `This way. ${r.text}`; }
    if (L) { this.h.setLight(L); return { day: 'Curtains open. There we are, a clear day.', dusk: 'Dusk it is. This is the hour the house was drawn for.', night: 'Lights low, stars out. Mind the pool.' }[L]; }
    if (has('price', 'cost', 'buy', 'rent', 'sale', 'book', 'visit', 'address')) return 'Verona House is a concept, so it isn’t for sale and I can’t take bookings. You’re welcome to wander for as long as you like.';
    if (has('who', 'you', 'name', 'juliet')) return 'I’m JULIET, the receptionist here. I’m an AI, so I never take a lunch break.';
    if (has('tour', 'show', 'round', 'around')) { this.h.go('kitchen'); return 'With pleasure. We’ll begin in the kitchen. Scroll, or press the right arrow, to carry on from room to room.'; }
    if (has('thank')) return 'My pleasure.';
    return 'I can take you to the kitchen, living room, games room, bedroom, bath or back outside, and I can switch between day, dusk and night. Which would you like?';
  }
  mic(d) {
    const b = $('mic'); b.hidden = false; let base = '', on = false;
    b.onclick = () => { if (on) { d.stop().catch(() => {}); return; } base = ''; d.start().catch(e => { if (e?.code === 'not_granted') b.hidden = true; }); };
    d.onPartial(({ text }) => { $('say').value = (base + ' ' + text).trim(); }); d.onFinal(({ text }) => { base = (base + ' ' + text).trim(); $('say').value = base; });
    d.onState(({ state }) => { const was = on; on = state === 'listening'; b.setAttribute('aria-pressed', on); $('say').placeholder = on ? 'Listening' : 'Ask JULIET'; if (was && !on) { const t = $('say').value.trim(); if (t) { $('say').value = ''; this.send(t); } } });
  }
}
