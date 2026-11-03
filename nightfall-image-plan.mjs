/* NightFall scene-specific art direction. Pure, testable, save-neutral.
 * The current action wins over generic genre art and last scene's staging.
 */
const clean=(value,max=1000)=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const sexualTerms=/\b(?:naked|nude|undress(?:ed|ing)?|explicit(?:ly)?|porn(?:ographic)?|intercourse|genitals?|fetish(?:istic)?|sexual(?:ly)?|erotic|masturbat\w*|orgasm\w*|penetrat\w*)\b/gi;
const normalizeSafeText=(value,max)=>clean(value,max).replace(sexualTerms,'romantic').replace(/\s+/g,' ').trim();
const currentMovement=/\b(?:stand(?:s|ing)?|stood|rise(?:s|n)?|gets? up|got up|sit(?:s|ting)?|sat|lie(?:s|ing)?|lay|move(?:s|d|ing)?|walk(?:s|ed|ing)?|run(?:s|ning)?|ran|enter(?:s|ed|ing)?|leave(?:s|s|ing)?|left|crouch(?:es|ed|ing)?|kneel(?:s|ing)?|climb(?:s|ed|ing)?|turn(?:s|ed|ing)?|pull(?:s|ed|ing)?|push(?:es|ed|ing)?)\b/i;
function characterCast(body){
  return normalizeSafeText(body?.castBible,660);
}
function personAge(body){
  const explicit=body?.storyAge!==null&&body?.storyAge!==undefined?Number(body.storyAge):Number(body?.audience?.age);
  return Number.isInteger(explicit)&&explicit>=1&&explicit<=100?explicit:null;
}
function sceneDetails(body){
  const location=clean(body?.label||'Current saved location',110);
  const title=clean(body?.title,120);
  const hero=clean(body?.hero||'the protagonist',75);
  const speaker=clean(body?.speaker,75);
  const gender=clean(body?.heroGender,20);
  const narrative=normalizeSafeText(body?.narrative,940);
  const direction=normalizeSafeText(body?.visualDirection,500);
  const line=normalizeSafeText(body?.line,100);
  const cast=characterCast(body);
  const genre=normalizeSafeText(body?.genre,85).replace(/\b(?:ecchi|ecci)\b/gi,'adult romance');
  const prior=body?.playerSpace&&typeof body.playerSpace==='object'&&!Array.isArray(body.playerSpace)?
    clean(JSON.stringify(body.playerSpace),380):'';
  const keepPriorSpatial=!currentMovement.test(narrative+' '+direction);
  return {location,title,hero,speaker,gender,narrative,direction,line,cast,genre,prior:keepPriorSpatial?prior:'',age:personAge(body)};
}
export function buildSceneImagePrompt(body={}){
  const s=sceneDetails(body);
  const audience=s.age!==null&&s.age<18?
    'All characters must be depicted age-appropriately, with no sexualized portrayal.':
    'All characters in romance must visibly be adults age 18 or older. Show only non-explicit affection and the clothing or opaque bedding described by this exact scene. Do not depict sexual acts, including when obscured by bedding or light.';
  return [
    'FINISHED CINEMATIC REALISTIC ANIME STORY FRAME, 2D visual novel illustration, phone portrait 2:3.',
    'Premium finished artwork: expressive faces and hands, natural anatomy, clean linework, painted shadows, detailed environment, sharp focus.',
    'HIGHEST PRIORITY — SHOW THIS CURRENT SCENE, NOT A COVER, MEMORY OR GENERIC ROMANCE POSE:',
    'CURRENT ACTION AND ON-SCREEN FACTS: '+(s.narrative||s.title||'An unfolding story beat')+'.',
    'RECURRING CHARACTER IDENTITY: '+(s.cast||'Use each established face, hairstyle, eye color, build and clothing')+'.',
    'CURRENT STAGE AND CAMERA DIRECTION: '+(s.direction||'Show the actors completing the described immediate action')+'.',
    'CURRENT LOCATION: '+s.location+'. '+(s.title?'Moment: '+s.title+'.':''),
    'ACTOR OWNERSHIP: The protagonist is '+s.hero+(s.gender?' ('+s.gender+')':'')+'. '+(s.speaker?'Current speaking character is '+s.speaker+'. ':'')+'Only the named actor performs each stated action. A person holding an object stays that person. Do not substitute a different tool or weapon.',
    'PROPS AND POSE: Show the exact objects and current posture from the action. New movement overrides old pose. No invented or swapped tools.',
    s.prior?'UNCHANGED SPATIAL CONTEXT (only where the new action does not change it): '+s.prior+'.':'',
    'SETTING AND MOOD: '+(s.genre||'anime narrative')+'. '+(s.line?'Speaker emotion and expression should fit the spoken line; do not draw words: '+s.line+'.':''),
    audience,
    'One clear finished frame with all mentioned people and props, no duplicate characters, no sketch, no subtitles.'
  ].join(' ').replace(/\s+/g,' ').slice(0,2900);
}
export function buildSafeSceneRetryPrompt(body={}){
  const s=sceneDetails(body);
  // A provider-filtered request may be retried once with a safe visual wording;
  // keep the concrete scene and object ownership, never replace it with a generic chat.
  return [
    'Complete finished, beautifully detailed 2D anime visual novel illustration, portrait 2:3.',
    'Crisp expressive faces, accurate anatomy, polished color, detailed background, clean final shading.',
    'Depict the current location '+s.location+'.',
    'Current action and physical objects: '+normalizeSafeText(s.narrative,700)+'.',
    'Stage direction: '+normalizeSafeText(s.direction,430)+'.',
    'Character identities: '+(s.cast||s.hero+' and '+s.speaker)+'.',
    'Show each named character in their described position holding only their own props. Fully clothed, non-explicit depiction.',
    'The CURRENT action takes precedence over earlier positions. No invented objects, duplicate people, captions or unfinished art.'
  ].join(' ').replace(/\s+/g,' ').slice(0,2900);
}
