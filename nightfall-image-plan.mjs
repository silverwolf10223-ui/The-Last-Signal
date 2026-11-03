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
  const equipment=normalizeSafeText(body?.equipment,800);
  const genre=normalizeSafeText(body?.genre,85).replace(/\b(?:ecchi|ecci)\b/gi,'adult romance');
  const prior=body?.playerSpace&&typeof body.playerSpace==='object'&&!Array.isArray(body.playerSpace)?
    clean(JSON.stringify(body.playerSpace),380):'';
  const keepPriorSpatial=!currentMovement.test(narrative+' '+direction);
  return {location,title,hero,speaker,gender,narrative,direction,line,cast,equipment,genre,prior:keepPriorSpatial?prior:'',age:personAge(body)};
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
    'KNOWN ITEM OWNERSHIP (not every owned item must be shown): '+(s.equipment||'Only previously established items')+'. Never invent an extra gun, pepper spray, knife or other weapon. A pistol never becomes pepper spray, and one weapon must not become two.',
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
  // This is a distinct, non-sexual composition after a provider rejection.
  // Deliberately omit the rejected raw intimate action and stage direction.
  const ageRule=s.age!==null&&s.age<18?
    'If any character is under 18, portray only age-appropriate non-romantic physical interaction.':
    'Every depicted romantic character is a visibly adult person aged 18 or older.';
  const violent=/\b(?:aim\w*|shoot\w*|gunfire|gunshot|kill\w*|threat\w*|pistol|rifle|firearm|bullet|weapon|attack\w*)\b/i.test(s.narrative+' '+s.direction+' '+s.line);
  const sensitive=/\b(?:hips?|thighs?|breasts?|chest|lap|waist|cuddl\w*|snuggl\w*|kiss\w*|touch\w*|undress\w*|naked|nude|sexual\w*|blood\w*|gore|severed|tortur\w*)\b/i.test(s.narrative+' '+s.direction);
  const safeAction=violent?
    'Show the same doorway confrontation at the current location as a tense, nonviolent reaction shot. Characters exchange urgent looks and hold their positions; no attack, injury or threatening gesture.':
    sensitive?'Show the immediate nonsexual facial and environmental reaction to the current story beat; do not restage intimate or graphic contact.':
    'ACTUAL NONEXPLICIT ACTION: '+s.narrative+'. CAMERA: '+s.direction+'.';
  return [
    'Finished realistic 2D anime visual novel frame in portrait 2:3; detailed clean linework and painted background.',
    'CURRENT SCENE LOCATION: '+s.location+'. Preserve its weather, lighting, architecture and setting.',
    'ESTABLISHED CAST: '+(s.cast||[s.hero,s.speaker].filter(Boolean).join(' and '))+'. Keep their exact established faces, hairstyles, body builds and clothes.',
    'KNOWN PROP OWNERSHIP: '+(violent?'Keep previously established clothing and relative positions; omit visible weapon handling in this nonviolent alternative.':(s.equipment||'No additional invented props')+'. Show no unmentioned guns, sprays or weapons.'),
    safeAction,
    'Show fully clothed characters with expressive eyes and distinct reactions, natural hands and believable anatomy.',
    'No sexualized pose, nudity, intimate touching or implied sexual activity. '+ageRule,
    'This is the same story and place, not a cover image or unrelated scene. No captions, text, duplicate people or unfinished sketches.'
  ].join(' ').replace(/\s+/g,' ').slice(0,2900);
}
