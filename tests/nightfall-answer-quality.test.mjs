import assert from 'node:assert/strict';
import {questionKind,questionNotAnswered,questionCorrection,firstNpcReply,recoverGroundedSituationReply} from '../nightfall-answer-quality.mjs';

const source = (question, sceneText, extras={}) => ({
  questionKind:questionKind(question,true),
  spokenRecipient:'Claire',protagonist:'Kolt',
  priorScene:{text:sceneText,line:'Claire watches the door.'},...extras
});
const result = (reply,speaker='Claire') => ({speaker,line:reply,
  dialogue:[{speaker,text:reply}]});

assert.equal(questionKind('So, what’s going on?',true),'situation');
assert.equal(questionKind('What happened?',true),'situation');
assert.equal(questionKind('Why did you not take the potion?',true),'reason');
assert.equal(questionKind('Where are we?',true),'location');
assert.equal(questionKind('When did that happen?',true),'time');
assert.equal(questionKind('Swing the sword.',false),'');

const door=source("So, what's going on?",'The door handle rattles harder while Claire holds a handgun.');
assert.equal(questionNotAnswered(result("Stay close to me, Kolt. I'm stopping whoever's out there—no matter what."),door),true);
assert.equal(questionNotAnswered(result("I'm staying right here, no matter what comes through that door."),door),true,
  'Mentioning the door in a safety promise is still not an explanation.');
assert.equal(questionNotAnswered(result("I don't know."),door),true);
assert.equal(questionNotAnswered(result("Someone's rattling the handle outside. I don't know who they are."),door),false);
assert.equal(questionNotAnswered(result("They've been trying the door for a minute. I can't tell who it is."),door),false);
assert.match(questionCorrection(door),/WHAT IS GOING ON/);
const grounded=recoverGroundedSituationReply(result("Stay close to me, Kolt. I'm stopping whoever's out there."),door);
assert.match(grounded.line,/door handle/i);
assert.equal(questionNotAnswered(grounded,door),false);
assert.equal(recoverGroundedSituationReply(result('Stay close.'),source('What happened?','An ordinary quiet room.')).line,'Stay close.',
  'Unknown scene circumstances must not be invented by a fallback.');

const dungeon=source('What happened?','The stone hatch cracks open and blue runes light the staircase.',{spokenRecipient:'Warden Ilyra'});
assert.equal(questionNotAnswered(result('Watch your footing.','Warden Ilyra'),dungeon),true);
assert.equal(questionNotAnswered(result('The hatch just opened itself. Those runes were sealed this morning.','Warden Ilyra'),dungeon),false);

const where=source('Where are we?','Kolt has crossed into a cavern under the guild school.');
assert.equal(questionNotAnswered(result("Don't worry, I'll protect you."),where),true);
assert.equal(questionNotAnswered(result('Under the academy, in the old vault.'),where),false);

assert.equal(firstNpcReply({speaker:'Kolt',line:'I know',dialogue:[{speaker:'Claire',text:'The door is shaking.'}]},'Claire','Kolt'),'The door is shaking.');
console.log('PASS: situation, dungeon, location, who/why classification, direct reply recipient, no off-topic comfort');
