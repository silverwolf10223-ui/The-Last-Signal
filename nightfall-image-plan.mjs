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
  return normalizeSafeText(body?.castBible,660);
}
function personAge(body){
  const explicit=body?.storyAge!==null&&body?.storyAge!==undefined?Number(body.storyAge):Number(body?.audience?.age);
  return Number.isInteger(explicit)&&explicit>=1&&explicit<=100?explicit:null;
}
function sceneDetails(body){
  const location=clean(body?.label||'Current saved location',110);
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
  return [
    'FINISHED CINEMATIC REALISTIC ANIME STORY FRAME, 2D visual novel illustration, phone portrait 2:3.',
    'Premium finished artwork: expressive faces and hands, natural anatomy, clean linework, painted shadows, detailed environment, sharp focus.',
    'HIGHEST PRIORITY — SHOW THIS CURRENT SCENE, NOT A COVER, MEMORY OR GENERIC ROMANCE POSE:',
    s.runTitle?'INDEPENDENT STORY SAVE: '+s.runTitle+'. Draw only this run’s actors, location, wardrobe and objects. Never mix scenes from another save.':'',
    'CURRENT ACTION AND ON-SCREEN FACTS: '+currentAction+'.',
    pose?pose:'',
    wardrobeRule(s),
    'RECURRING CHARACTER IDENTITY: '+(s.cast||'Use each established face, hairstyle, eye color, build and clothing')+'.',
    'KNOWN ITEM OWNERSHIP (not every owned item must be shown): '+(s.equipment||'Only previously established items')+'. Never invent an extra gun, pepper spray, knife or other weapon. A pistol never becomes pepper spray, and one weapon must not become two.',
    'CURRENT STAGE AND CAMERA DIRECTION: '+(protectMinor?'Show a friendly, age-appropriate fully clothed scene.':(s.direction||'Show the actors completing the described immediate action'))+'.',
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
