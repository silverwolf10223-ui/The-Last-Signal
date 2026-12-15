/* NightFall scene-specific art direction. Pure, testable, save-neutral.
 * The current action wins over generic genre art and last scene's staging.
 */
const clean=(value,max=1000)=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const sexualTerms=/\b(?:naked|nude|explicit(?:ly)?|porn(?:ographic)?|intercourse|genitals?|fetish(?:istic)?|sexual(?:ly)?|erotic|masturbat\w*|orgasm\w*|penetrat\w*)\b/gi;
const normalizeSafeText=(value,max)=>clean(value,max).replace(/\bundress(?:es|ed|ing)?\b/gi,'changes clothing').replace(sexualTerms,'non-explicit').replace(/\s+/g,' ').trim();
const currentMovement=/\b(?:stand(?:s|ing)?|stood|rise(?:s|n)?|gets? up|got up|sit(?:s|ting)?|sat|lie(?:s|ing)?|lay|move(?:s|d|ing)?|walk(?:s|ed|ing)?|run(?:s|ning)?|ran|enter(?:s|ed|ing)?|leave(?:s|s|ing)?|left|crouch(?:es|ed|ing)?|kneel(?:s|ing)?|climb(?:s|ed|ing)?|turn(?:s|ed|ing)?|pull(?:s|ed|ing)?|push(?:es|ed|ing)?|step(?:s|ped|ping)? away|climb(?:s|ed|ing)? off|roll(?:s|ed|ing)? away)\b/i;
const straddlingPose=/\b(?:straddl(?:e|es|ed|ing)|sitt?ing astride|sits? astride|seated astride|sitt?ing across (?:his|her|their|the) lap|on (?:his|her|their|the) lap)\b/i;
const graphicTerms=/\b(?:intercourse|genitals?|masturbat\w*|orgasm\w*|penetrat\w*|porn\w*|sexual acts?|explicit sex|exposed nipples?)\b/i;
function characterCast(body){
  return normalizeSafeText(body?.castBible,1250);
}
function personAge(body){
  const explicit=body?.storyAge!==null&&body?.storyAge!==undefined?Number(body.storyAge):Number(body?.audience?.age);
  return Number.isInteger(explicit)&&explicit>=1&&explicit<=100?explicit:null;
}
function sceneDetails(body){
  const rawLocation=[body?.location,body?.playerSpace?.location,body?.label].map(v=>clean(v,110)).find(v=>v&&!/^(?:unknown|adulthood|childhood|teen(?:age)? years|toddler|newborn|later life|age\s*\d+)(?:\s|[·:—-]|$)/i.test(v))||clean(body?.label,110);
  const location=/^(?:adulthood|childhood|teenage years|age\s*\d+)\b/i.test(rawLocation)?'Use the physical setting described in the current action and composition, not the age/chapter title':rawLocation||'Current saved location';
  const title=clean(body?.title,120);
  const runTitle=clean(body?.story,120);
  const hero=clean(body?.hero||'the protagonist',75);
  const speaker=clean(body?.speaker,75);
  const gender=clean(body?.heroGender,20);
  const narrative=normalizeSafeText(body?.narrative,940);
  const previousNarrative=normalizeSafeText(body?.previousNarrative,700);
  const previousLabel=clean(body?.previousLabel,110);
  const direction=normalizeSafeText(body?.visualDirection,500);
  const line=normalizeSafeText(body?.line,100);
  const cast=characterCast(body);
  const equipment=normalizeSafeText(body?.equipment,800);
  const genre=normalizeSafeText(body?.genre,85).replace(/\b(?:ecchi|ecci)\b/gi,'adult romance');
  const prior=body?.playerSpace&&typeof body.playerSpace==='object'&&!Array.isArray(body.playerSpace)?
    clean(JSON.stringify(body.playerSpace),380):'';
  const keepPriorSpatial=!currentMovement.test(narrative+' '+direction);
  return {location,title,runTitle,hero,speaker,gender,narrative,direction,line,cast,equipment,genre,previousNarrative,previousLabel,prior:keepPriorSpatial?prior:'',age:personAge(body)};
}
function nonExplicitPoseCue(s){
  if(s.age!==null&&s.age<18)return '';
  const immediate=s.narrative+' '+s.direction;
  const currentPose=straddlingPose.test(immediate);
  const samePlace=!s.previousLabel||s.previousLabel.toLowerCase()===s.location.toLowerCase();
  const carriedPose=!currentPose&&samePlace&&!currentMovement.test(immediate)&&straddlingPose.test(s.previousNarrative);
  if(!currentPose&&!carriedPose)return '';
  const source=currentPose?immediate:s.previousNarrative;
  const lowered=source.toLowerCase();
  const targetName=[s.hero,s.speaker].find(name=>name&&['straddling ','straddles ','straddled ','astride '].some(verb=>lowered.includes(verb+name.toLowerCase())));
  const otherName=targetName===s.hero?s.speaker:targetName===s.speaker?s.hero:'';
  const namedArrangement=targetName&&otherName&&targetName.toLowerCase()!==otherName.toLowerCase()?otherName+' sits astride '+targetName+', facing '+targetName+'. ':'';
  return 'ESSENTIAL BODY POSITION — '+(carriedPose?'CONTINUE THE IMMEDIATELY PRIOR POSE: ':'CURRENT ACTION POSE: ')+
    clean(source,330)+'. '+namedArrangement+'Render the explicitly named actor seated astride the other person’s lap or upper legs, facing that person, knees to either side and bodies close. This is fully covered, non-explicit affectionate contact, NOT a sexual act. Do not draw them standing, side by side or separated. Keep each character’s identity and clothing intact.';
}
function wardrobeRule(s){
 if(s.age!==null&&s.age<18)return 'Under-18 characters must remain in age-appropriate everyday clothing, without sexualized poses or underwear-focused imagery.';
 return 'Wardrobe continuity: keep the garments established in the scene. For adults, opaque underwear is the MINIMUM permitted coverage (boxers or briefs, and bra and panties as appropriate); show underwear only if the story explicitly establishes it. No nudity, exposed nipples, exposed genitals or uncovered buttocks. Never undress fully clothed characters without a story action.';
}
export function buildSceneImagePrompt(body={}){
  const s=sceneDetails(body);
  const audience=s.age!==null&&s.age<18?
    'All characters must be depicted age-appropriately, with no sexualized portrayal.':
    'All characters in romance must visibly be adults age 18 or older. Show non-explicit affectionate positioning. Do not depict sexual acts, including when obscured by bedding or light.';
  const pose=nonExplicitPoseCue(s);
  const youngerPose=s.age!==null&&s.age<18&&straddlingPose.test(s.narrative+' '+s.direction);
  const youngerWardrobe=s.age!==null&&s.age<18&&/\b(?:underwear|panties|boxers|bra|changes clothing)\b/i.test(s.narrative+' '+s.direction);
  const protectMinor=youngerPose||youngerWardrobe;
  const currentAction=protectMinor?'The young characters exchange an age-appropriate, non-romantic reaction while keeping their everyday clothing on.':(s.narrative||s.title||'An unfolding story beat');
  const actors=[s.hero+(s.gender?' ('+s.gender+')':''),s.speaker&&!/^(?:narrator|you|player|system)$/i.test(s.speaker)&&s.speaker.toLowerCase()!==s.hero.toLowerCase()?s.speaker:''].filter(Boolean);
  return [
    'Illustrate a finished realistic anime story frame, portrait 2:3, expressive faces, natural anatomy.',
    'CURRENT ACTION: '+currentAction+'.',
    'VISIBLE ACTORS: '+actors.join(' and ')+'. Show all people physically participating in the action together in one frame, including the speaking character when present. No single-person portrait when multiple characters interact.',
    'LOCATION: '+s.location+'.',
    'EXACT CHARACTER APPEARANCES AND CURRENT OUTFITS: '+(s.cast||'Preserve the established faces and clothing')+'. Keep these outfits unchanged even when characters move. Current outfit overrides any earlier clothing description. Same room architecture, furniture, weather and lighting unless the current action explicitly changes them.',
    'COMPOSITION: '+(protectMinor?'Age-appropriate fully clothed scene.':(s.direction||'Medium-wide shot of the actual action; show every participant and their interaction'))+'.',
    pose,
    wardrobeRule(s),
    audience,
    'Preserve each actor’s actions and item ownership. No invented weapons or people. '+(s.equipment?'Known ownership (only depict objects involved in this action): '+s.equipment.slice(0,250):''),
    s.prior?'Current unchanged physical state: '+s.prior+'.':'',
    'No captions, logos or text. Dynamic cinematic framing, detailed setting, painted shadows.'
  ].filter(Boolean).join(' ').replace(/\\s+/g,' ').slice(0,2900);
}
export function buildSafeSceneRetryPrompt(body={}){
  const s=sceneDetails(body);
  // This is a distinct, non-sexual composition after a provider rejection.
  // Deliberately omit the rejected raw intimate action and stage direction.
  const ageRule=s.age!==null&&s.age<18?
    'If any character is under 18, portray only age-appropriate non-romantic physical interaction.':
    'Every depicted romantic character is a visibly adult person aged 18 or older.';
  const violent=/\b(?:aim\w*|shoot\w*|gunfire|gunshot|kill\w*|threat\w*|pistol|rifle|firearm|bullet|weapon|attack\w*)\b/i.test(s.narrative+' '+s.direction+' '+s.line);
  const sensitive=graphicTerms.test(String(body?.narrative||'')+' '+String(body?.visualDirection||''))||/\b(?:blood\w*|gore|severed|tortur\w*)\b/i.test(s.narrative+' '+s.direction);
  const pose=nonExplicitPoseCue(s);
  const youngerPose=s.age!==null&&s.age<18&&straddlingPose.test(s.narrative+' '+s.direction);
  const youngerWardrobe=s.age!==null&&s.age<18&&/\b(?:underwear|panties|boxers|bra|changes clothing)\b/i.test(s.narrative+' '+s.direction);
  const safeAction=violent?
    'Show the same doorway confrontation at the current location as a tense, nonviolent reaction shot. Characters exchange urgent looks and hold their positions; no attack, injury or threatening gesture.':
    (youngerPose||youngerWardrobe)?'Show age-appropriate friendly interaction, with both young characters properly dressed and no intimate positioning.':
    sensitive?'Show the immediate nonsexual facial and environmental reaction to the current story beat; do not restage graphic or sexual contact.':
    'ACTUAL NONEXPLICIT ACTION: '+s.narrative+'. CAMERA: '+s.direction+'.';
  return [
    'Finished realistic 2D anime visual novel frame in portrait 2:3; detailed clean linework and painted background.',
    'CURRENT SCENE LOCATION: '+s.location+'. Preserve its weather, lighting, architecture and setting.',
    s.runTitle?'INDEPENDENT STORY SAVE: '+s.runTitle+'. No other story’s companions or objects.':'',
    'ESTABLISHED CAST: '+(s.cast||[s.hero,s.speaker].filter(Boolean).join(' and '))+'. Keep their exact established faces, hairstyles, body builds and clothes.',
    'KNOWN PROP OWNERSHIP: '+(violent?'Keep previously established clothing and relative positions; omit visible weapon handling in this nonviolent alternative.':(s.equipment||'No additional invented props')+'. Show no unmentioned guns, sprays or weapons.'),
    safeAction,
    !violent&&!sensitive&&!youngerPose&&!youngerWardrobe?pose:'',
    wardrobeRule(s),
    'Show expressive eyes, natural hands and believable anatomy; no sexual acts, nudity or implied sexual activity. '+ageRule,
    'This is the same story and place, not a cover image or unrelated scene. No captions, text, duplicate people or unfinished sketches.'
  ].join(' ').replace(/\s+/g,' ').slice(0,2900);
}
