/* NightFall · story-question quality gate.
 * Pure validation of a generated scene. No save writes or network calls.
 */

const text = value => String(value ?? '').replace(/[’‘]/g, "'").trim();
const normalized = value => text(value).replace(/\s+/g, ' ').toLowerCase();

export function questionKind(action, spoken = false) {
  if (!spoken) return '';
  const q = normalized(action).replace(/^(?:so|hey|um|uh|well|listen|please|claire|ilyra)[,\s:]+/g, '');
  if (!q || !(/\?/.test(q) || /^(?:who|what|where|when|why|how|which|is|are|can|could|do|did|does|would|should)\b/.test(q))) return '';
  if (/\bwhy\b/.test(q)) return 'reason';
  if (/\b(?:what(?:'s| is)? going on|what(?:'s| is)? happen(?:ing|ed)|what just happened|what(?:'s| is)? wrong|what is the situation|are we under attack)\b/.test(q)) return 'situation';
  if (/^(?:who|who's|who is|whose)\b/.test(q)) return 'identity';
  if (/^(?:where|where's|where is)\b/.test(q)) return 'location';
  if (/^(?:when|when's|when is|how long)\b/.test(q)) return 'time';
  if (/^(?:how|how's|how is)\b/.test(q)) return 'method';
  return 'detail';
}

const situationClues = [
  [/\b(?:door|handle|knob|lock|entrance|threshold|doorway)\b/i,/\b(?:door|handle|knob|lock|entrance|threshold|doorway|trying to get in|breaking in)\b/i],
  [/\b(?:window|glass|curtain)\b/i,/\b(?:window|glass|curtain|through the pane)\b/i],
  [/\b(?:footstep|noise|knock|bang|rattl|voice|whisper|sound|heard|hear)\w*/i,/\b(?:footstep|noise|knock|bang|rattl|voice|whisper|sound|heard|hear|someone outside)\w*/i],
  [/\b(?:intruder|attacker|enemy|monster|creature|raider|zombie|soldier|guard)\w*/i,/\b(?:intruder|attacker|enemy|monster|creature|raider|zombie|soldier|guard|attack|under fire)\w*/i],
  [/\b(?:fire|smoke|flame|burn|alarm|siren)\w*/i,/\b(?:fire|smoke|flame|burn|alarm|siren|evacuat)\w*/i],
  [/\b(?:vault|rune|trap|stair|hatch|gate|portal|spell)\w*/i,/\b(?:vault|rune|trap|stair|hatch|gate|portal|spell|magic)\w*/i],
  [/\b(?:car|engine|road|truck|vehicle|tire)\w*/i,/\b(?:car|engine|road|truck|vehicle|tire|driv)\w*/i],
  [/\b(?:blood|injur|wound|hurt|unconscious|passed out)\w*/i,/\b(?:blood|injur|wound|hurt|unconscious|passed out|bleed|faint)\w*/i]
];

const emptyComfort = /\b(?:stay (?:close|with me|down|safe)|don't worry|do not worry|trust me|i(?:'ll| will) protect|i(?:'ll| will) stop|nothing (?:will|can) hurt|i(?:'m| am) (?:right here|not going anywhere)|no matter what|we(?:'ll| will) be okay|make it count|just wait|watch out)\b/i;
const observational = /\b(?:hear|heard|saw|seen|noticed|watch|look|someone|something|trying|broke|knocked|rattl|open|closed|stole|took|hit|fell|collapsed|escaped|follow|attack|hurt|trap|blocked|outside|inside|because|since|after|when|found|missing|lost|dead|alive|has been|there is|there are|seems)\w*/i;
const uncertainty = /\b(?:i (?:don't|do not|can't|cannot) know|not sure|no idea|hard to tell|haven't seen|haven't heard|can't tell|unclear|we don't know)\b/i;
const eventDetail = /\b(?:rattl|knock|pound|bang|heard|hear|saw|seen|noticed|trying|breaking|broke|opened|opening|closed|locked|unlocked|attack|chasing|chased|hurt|bleeding|collapsed|fell|escaped|tripped|stealing|stole|taking|took|blocked|triggered|sounded|rang|burning|smok|firing|shot|arrived|entered|found|lost|disappeared|moving|coming|headed|approaching|follow|stuck|trapped)\w*\b|\bsomeone(?:'s| is)?\s+(?:at|outside|behind|inside|trying)\b|\b(?:there's|there is)\s+(?:a |an )?(?:fire|intruder|monster|attacker|person|trap|threat)\b/i;

export function firstNpcReply(result, recipient = '', protagonist = '') {
  const replies = Array.isArray(result?.dialogue) ? result.dialogue.filter(d => d && text(d.text)) : [];
  const norm = value => normalized(value).replace(/[^a-z ]/g, '');
  const isNpc = name => norm(name) && norm(name) !== norm(protagonist) && !/^(?:narrator|player|you)$/.test(norm(name));
  const target = norm(recipient);
  const matching = target && replies.find(d => norm(d.speaker) === target);
  if (matching) return text(matching.text);
  const line = text(result?.line), speaker = text(result?.speaker);
  if (line && isNpc(speaker) && (!target || norm(speaker) === target)) return line;
  return text(replies.find(d => isNpc(d.speaker))?.text);
}

export function questionNotAnswered(result, source) {
  const kind = source?.questionKind || '';
  if (!kind) return false;
  const reply = firstNpcReply(result, source.spokenRecipient, source.protagonist);
  if (!reply) return true;
  const short = normalized(reply);
  if (kind === 'reason') return false; // Existing why-reason and bed-specific checks handle this.
  if (kind === 'situation') {
    const scene = text(source?.priorScene?.text || source?.current?.text)+' '+text(source?.priorScene?.line || source?.current?.line);
    const presentClues = situationClues.filter(([inScene])=>inScene.test(scene));
    const grounded = presentClues.some(([,inReply])=>inReply.test(reply));
    const admitsButInforms = uncertainty.test(reply) && eventDetail.test(reply);
    // A weapon or doorway being mentioned as part of a promise is not the
    // explanation the player asked for. Require an actual observed event.
    if (presentClues.length) return !(grounded && (eventDetail.test(reply) || admitsButInforms));
    if (emptyComfort.test(reply) && !observational.test(reply)) return true;
    return !(eventDetail.test(reply) || admitsButInforms);
  }
  if (kind === 'identity') {
    return !(/\b(?:don't know who|do not know who|not sure who|can't tell who|cannot tell who|no idea who|unknown (?:person|identity)|name is|named |it's |it is |that's |that is |the (?:intruder|attacker|guard|man|woman|student|teacher|person|monster|creature)|someone i (?:recognize|know))\b/i.test(short));
  }
  if (kind === 'location') {
    return !(/\b(?:in|inside|outside|at|near|by|behind|beside|under|above|across|between|north|south|east|west|room|floor|street|school|town|city|dungeon|castle|hotel|vault|hallway|corridor|unknown|not sure where|don't know where|can't tell where)\b/i.test(short));
  }
  if (kind === 'time') {
    return !(/\b(?:now|today|tonight|tomorrow|yesterday|soon|later|before|after|since|until|already|minutes?|hours?|days?|weeks?|months?|years?|morning|night|dawn|dusk|o'clock|not sure when|don't know when|can't tell when)\b|\b\d{1,2}(?::\d\d)?\s*(?:am|pm)\b/i.test(short));
  }
  // More open-ended questions should not be rejected for phrasing alone. But
  // a pure safety slogan is never an answer to a concrete player question.
  return emptyComfort.test(reply) && !observational.test(reply) && !uncertainty.test(reply);
}

export function questionCorrection(source) {
  const kind = source?.questionKind;
  if (kind === 'situation') return 'The player asked WHAT IS GOING ON. The FIRST reply must identify the actual ongoing event with a specific observable clue from the immediately preceding scene (door/handle/noise, attackers, trap, smoke, etc. if established). Admit uncertainty about who or why if unknown. "Stay close," "I will protect you," "I am stopping whoever is out there," and other safety promises ALONE DO NOT ANSWER. Give the factual explanation first, then a brief natural reaction. Never invent an explanation or a weapon.';
  if (kind === 'identity') return 'The player asked WHO. Identify the person if actually known; otherwise say you do not know who it is and give a concrete observed clue. Do not change the topic.';
  if (kind === 'location') return 'The player asked WHERE. State the exact known location, or admit it is unknown and describe what you can actually see. No generic reassurance.';
  if (kind === 'time') return 'The player asked WHEN. Give a known time or a reasoned estimate, or admit when is unknown. Do not promise help instead.';
  if (kind === 'method') return 'The player asked HOW. Explain the actual method or admit you do not know, providing observed facts. Do not dodge with affection, warnings, or unrelated actions.';
  return 'The first NPC reply MUST answer the exact latest player question with known facts, or admit uncertainty with an observable reason. A comforting slogan, repeated warning, refusal to discuss, or action-only promise is not a substantive reply.';
}

// Only after a model AND its one corrective retry both evade a situational
// question, answer from witnessed scene evidence. Never guess an attacker,
// motive, hidden clue, missing object or event that was not already narrated.
export function recoverGroundedSituationReply(result, source) {
  if (source?.questionKind !== 'situation' || !questionNotAnswered(result,source)) return result;
  const previous = text(source?.priorScene?.text || source?.current?.text);
  const speaker = text(source?.spokenRecipient || result?.speaker);
  if (!/^[A-Za-z][A-Za-z' -]{1,60}$/.test(speaker) ||
      normalized(speaker) === normalized(source?.protagonist)) return result;
  let answer='';
  if (/\b(?:door|handle|lock|knob|entrance)\b/i.test(previous) &&
      /\b(?:rattl|knock|pound|bang|forc|trying|tries|tug|turn|shak)\w*/i.test(previous)) {
    const someone=/\b(?:someone|somebody|intruder|person|attacker|man|woman)\b[^.!?]{0,90}\b(?:door|lock|handle|knob)\b|\b(?:door|lock|handle|knob)\b[^.!?]{0,90}\b(?:someone|somebody|intruder|person|attacker)\b/i.test(previous);
    answer=someone
      ? "Someone's trying the door. I can hear the handle moving, but I don't know who it is."
      : "The door handle keeps rattling. I don't know what's causing it yet.";
  } else if (/\b(?:hatch|vault|rune|trap|stair|gate|portal)\b/i.test(previous) &&
             /\b(?:open|glow|flash|flicker|creak|shif|trigger|activat|mov)\w*/i.test(previous)) {
    answer="The hatch and runes are moving. I saw it happen, but I don't know what triggered it.";
  } else if (/\b(?:fire|smoke|flame|alarm|siren)\b/i.test(previous) &&
             /\b(?:burn|smok|ring|sound|flash|spread|flame)\w*/i.test(previous)) {
    answer="There's smoke or an alarm going off. I can see the danger, but I can't tell what started it yet.";
  } else if (/\b(?:intruder|attacker|monster|creature|raider|zombie|soldier)\b/i.test(previous) &&
             /\b(?:attack|pursu|chase|charg|rush|break|strik|hit|shoot)\w*/i.test(previous)) {
    answer="We're being attacked right now. I can see the threat, but I don't know its reason yet.";
  }
  if (!answer) return result;
  const updated={...result,speaker,line:answer,repeatedNpcReply:false,
    dialogue:[{speaker,text:answer,emotion:'alert'},
      ...(Array.isArray(result.dialogue)?result.dialogue.filter(d=>d?.speaker&&normalized(d.speaker)!==normalized(speaker)).slice(0,1):[])]};
  return questionNotAnswered(updated,source)?result:updated;
}
