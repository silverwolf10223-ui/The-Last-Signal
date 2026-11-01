/* The Last Signal v6.4.1 — player-facing conversation & declutter layer.
   It enhances existing story slots; it does not rename or clear any save keys. */
(() => {
  'use strict';
  const stage = document.getElementById('stage');
  const panel = stage?.querySelector('.talk-overlay');
  const topbar = stage?.querySelector('.story-topbar');
  const nav = document.getElementById('gameNav');
  if (!panel || !topbar || !nav) return;
  const byId = id => document.getElementById(id);
  const clean = (value, length = 900) => String(value ?? '').trim().slice(0, length);
  const conciseReply = value => {
    const raw=clean(value,900).replace(/\s+/g,' ').trim();
    const sentences=raw.match(/[^.!?]+[.!?]+(?:[”"'](?=\s|$))?|[^.!?]+$/g)||[raw];
    return sentences.slice(0,2).join(' ').trim().slice(0,300);
  };
  const node = (tag, className, value) => {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (value !== undefined) e.textContent = value;
    return e;
  };
  const safeState = () => typeof state !== 'undefined' && state && typeof state === 'object' ? state : null;
  const safeWorld = () => typeof selected !== 'undefined' && selected?.scenes ? selected : null;
  const currentScene = () => {
    const w = safeWorld(), s = safeState();
    return w ? (s?.aiScenes?.[s?.scene] || w.scenes[s?.scene] || w.scenes[w.start] || Object.values(w.scenes)[0] || {}) : {};
  };
  const getTurns = () => {
    const s = safeState();
    if (!s) return [];
    if (!Array.isArray(s.chatTurns)) s.chatTurns = [];
    return s.chatTurns;
  };
  const characterNames = () => {
    const w = safeWorld(), sc = currentScene();
    const names = [sc.speaker, ...(w ? Object.values(w.scenes).map(item => item?.speaker) : [])]
      .map(name => clean(name, 70))
      .filter(name => name && !/^(you|narrator|unknown)$/i.test(name));
    const unique = [...new Set(names)].slice(0, 28);
    return unique.length ? unique : ['Story character'];
  };

  // Keep the visible home choices focused on the three real play modes.
  const heroTitle = document.querySelector('.tls-home-hero h2');
  if (heroTitle) heroTitle.innerHTML = 'Your story.<br><em>Your decisions.</em>';
  const heroCopy = document.querySelector('.tls-home-hero .tls-hero-content > p');
  if (heroCopy) heroCopy.textContent = 'Explore a world, meet its characters, and shape what happens next.';
  const heroTag = document.querySelector('.tls-home-hero .tls-eyebrow');
  if (heroTag) heroTag.textContent = '✧ ANIME STORIES · LIVING CHARACTERS';
  const menuLabel = document.querySelector('#library > .tls-menu-title > span');
  if (menuLabel) menuLabel.textContent = 'START OR CONTINUE';
  const selectCard = byId('selectOption');
  if (selectCard) {
    const label = selectCard.querySelector('b'), sub = selectCard.querySelector('small');
    if (label) label.textContent = 'Explore Stories & Characters';
    if (sub) sub.textContent = 'Choose an illustrated world and meet its people.';
  }
  const createSub = byId('createOption')?.querySelector('small');
  if (createSub) createSub.textContent = 'Describe your idea to create a new adventure.';
  const savesLabel = byId('myStoriesOption')?.querySelector('b');
  if (savesLabel?.firstChild?.nodeType === Node.TEXT_NODE) savesLabel.firstChild.textContent = 'Load Saves ';

  // Remove only preview-only drawer entries, not RPG data or features.
  ['world', 'base', 'timeline'].forEach(name => nav.querySelector('[data-panel="' + name + '"]')?.remove());
  const peopleNav = nav.querySelector('[data-panel="relationships"]');
  if (peopleNav) peopleNav.querySelector('span:last-child').innerHTML = 'People<small>Conversations & connections</small>';
  const oldToggle = [...topbar.querySelectorAll('button')].find(b => b.textContent.trim() === 'Talk');
  if (oldToggle) oldToggle.classList.add('tls64-old-talk-toggle');
  const storyTab = node('button', 'btn tls64-mode', 'Story');
  const chatTab = node('button', 'btn tls64-mode', 'Chat');
  storyTab.type = chatTab.type = 'button';
  storyTab.setAttribute('aria-pressed', 'true');
  chatTab.setAttribute('aria-pressed', 'false');
  storyTab.setAttribute('aria-label', 'Story choices and scene');
  chatTab.setAttribute('aria-label', 'Talk to a story character');
  topbar.insertBefore(storyTab, byId('gameMenuBtn'));
  topbar.insertBefore(chatTab, byId('gameMenuBtn'));

  const head = node('div', 'tls64-chat-head');
  const avatar = node('div', 'tls64-avatar', '✦');
  avatar.setAttribute('aria-hidden', 'true');
  const person = node('div', 'tls64-chat-person');
  const whoLabel = node('label', '', 'Talk with');
  const picker = node('select', '');
  picker.id = 'tls64CharacterPicker';
  whoLabel.htmlFor = picker.id;
  person.append(whoLabel, picker);
  head.append(avatar, person);
  const hint = node('p', 'tls64-chat-hint', 'Conversations are saved in this adventure. Story choices change the actual plot.');
  const stream = node('div', 'tls64-chat-stream');
  stream.id = 'tls64ChatStream';
  stream.setAttribute('role', 'log');
  stream.setAttribute('aria-label', 'Conversation history');
  stream.setAttribute('aria-live', 'polite');
  const suggestions = node('div', 'tls64-suggestions');
  suggestions.id = 'tls64Suggestions';
  const chatInput = byId('words'), sendButton = byId('sendBtn'), status = byId('status');
  panel.insertBefore(head, panel.firstChild);
  panel.insertBefore(hint, panel.querySelector('.voice-row'));
  panel.insertBefore(stream, panel.querySelector('.voice-row'));
  panel.insertBefore(suggestions, panel.querySelector('.voice-row'));
  if (chatInput) {
    chatInput.placeholder = 'Say something, ask, or take a small action…';
    chatInput.setAttribute('aria-label', 'Your message to the selected character');
    chatInput.maxLength = 900;
  }
  if (sendButton) sendButton.textContent = 'Send';

  function selectedCharacter() {
    return picker.value || safeState()?.chatTarget || clean(currentScene().speaker, 70) || 'Story character';
  }
  function updateCharacters() {
    if (!safeWorld() || !safeState()) return;
    const s = safeState(), names = characterNames();
    const preferred = names.includes(s.chatTarget) ? s.chatTarget : names[0];
    const old = [...picker.options].map(o => o.value);
    if (old.join('\u0000') !== names.join('\u0000')) {
      picker.replaceChildren();
      names.forEach(name => {
        const option = node('option', '', name);
        option.value = name;
        picker.append(option);
      });
    }
    picker.value = preferred;
    s.chatTarget = preferred;
    avatar.textContent = clean(preferred, 1).toUpperCase() || '✦';
  }
  function drawSuggestions(items = []) {
    suggestions.replaceChildren();
    for (const label of items.filter(x => typeof x === 'string' && x.trim()).slice(0, 3)) {
      const button = node('button', '', clean(label, 130));
      button.type = 'button';
      button.onclick = () => sendMessage(label);
      suggestions.append(button);
    }
  }
  function renderChat() {
    stream.replaceChildren();
    const target = selectedCharacter();
    const relevant = getTurns().filter(t => t?.speaker === target);
    if (!relevant.length) {
      stream.append(node('p', 'tls64-empty', 'Start a conversation with ' + target + '. You can ask questions, build connections, or explore the scene.'));
    } else {
      relevant.slice(-50).forEach(turn => {
        const bubble = node('div', 'tls64-bubble ' + (turn.role === 'user' ? 'player' : 'character'));
        bubble.append(node('small', '', turn.role === 'user' ? 'YOU' : target), node('p', '', clean(turn.text)));
        stream.append(bubble);
      });
    }
    stream.scrollTop = stream.scrollHeight;
  }
  function setMode(mode, persist = true) {
    if (!safeWorld() || !document.body.classList.contains('playing')) return;
    const chat = mode === 'chat';
    // An unchanged class must not be rewritten here: on some Android WebViews
    // doing so queues another class-attribute MutationObserver notification.
    if (document.body.classList.contains('tls64-chat-view') !== chat) {
      document.body.classList.toggle('tls64-chat-view', chat);
    }
    storyTab.setAttribute('aria-pressed', String(!chat));
    chatTab.setAttribute('aria-pressed', String(chat));
    panel.classList.toggle('hide', !chat);
    if (persist && safeState()) {
      safeState().tls64Mode = chat ? 'chat' : 'story';
      saveProgress();
    }
    if (chat) { updateCharacters(); renderChat(); }
  }
  storyTab.onclick = () => setMode('story');
  chatTab.onclick = () => setMode('chat');
  picker.onchange = () => {
    const s = safeState();if (!s) return;
    s.chatTarget = picker.value;
    avatar.textContent = clean(s.chatTarget, 1).toUpperCase() || '✦';
    drawSuggestions();
    renderChat();
    saveProgress();
  };

  function rememberTurn(s, role, message, target) {
    if (!Array.isArray(s.chatTurns)) s.chatTurns = [];
    s.chatTurns.push({role, text:clean(message), speaker:clean(target, 70), at:Date.now()});
    s.chatTurns = s.chatTurns.slice(-80);
  }
  function trackPerson(s, target, reply) {
    if (!Array.isArray(s.relationships)) s.relationships = [];
    let person = s.relationships.find(p => p && typeof p === 'object' && p.name === target);
    if (!person) {
      person = {name:target, conversations:0, lastSpokeAt:0, lastReply:''};
      s.relationships.push(person);
    }
    person.conversations = Math.min(9999, Math.max(0, Number(person.conversations) || 0) + 1);
    person.lastSpokeAt = Date.now();
    person.lastReply = clean(reply, 200);
  }
  async function sendMessage(raw) {
    const message = clean(raw, 900), s = safeState(), w = safeWorld();
    if (!message || !s || !w || !sendButton || sendButton.disabled) return;
    const target = selectedCharacter(), scene = currentScene();
    const slot = typeof activeSlotId !== 'undefined' ? activeSlotId : null;
    const previous = getTurns().filter(t => t?.speaker === target).slice(-12)
      .map(t => ({role:t.role, text:clean(t.text)}));
    // Private story dialogue and chat share a single conversational reality.
    // Do not give another NPC the player's lines, or treat an accusation as a
    // confirmed world fact. Keep only turns in which this person participated.
    const storyTurns = (s.nfDialogueTurns || []).filter(t =>
      (t.responses || []).some(r => clean(r.speaker,70).toLowerCase() === target.toLowerCase())).slice(-6);
    const storyHistory = storyTurns.flatMap(t => [
      {role:'user',text:clean(t.player,500)},
      ...t.responses.filter(r => clean(r.speaker,70).toLowerCase() === target.toLowerCase())
        .map(r => ({role:'assistant',text:clean(r.text,400)}))
    ]).slice(-12);
    const fullHistory = [...storyHistory,...previous].slice(-20);
    const charHistory = fullHistory.map(t => (t.role === 'user' ? 'Player: ' : target + ': ') + t.text).join('\n');
    const voiceSamples = storyHistory.filter(t=>t.role==='assistant').slice(-4).map(t=>t.text);
    const relationship = (s.relationships || []).find(p => p?.name === target);
    rememberTurn(s, 'user', message, target);
    saveProgress();
    renderChat();
    drawSuggestions();
    sendButton.disabled = true;
    if (chatInput) chatInput.value = '';
    if (status) status.textContent = target + ' is thinking…';
    try {
      let result;
      if (tlsOnlineAI()) {
        const response = await fetch(tlsApiPath('/api/conversation-generator'), {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({
            character:{name:target, genre:w.genre,
              personality:'Remain the SAME character from the story. Answer the exact player words in 1–2 natural sentences. React without taking extra actions on the player’s behalf, resolving other scenes, repeating, generic teasing or changing the subject. Past lines: '+clean(voiceSamples.join(' | '),700),
              relationship:relationship?('Status: '+clean(relationship.status,55)+'; trust '+(Number(relationship.trust)||0)+'; friendship '+(Number(relationship.friendship)||0)+'; romance '+(Number(relationship.romance)||0)):'New acquaintance',
              setting:clean(scene.label, 180)},
            storyContext:{title:w.title, genre:w.genre, hero:s.character?.name||s.playerName||w.hero, scene:clean(s.scene, 100), speaker:clean(scene.speaker, 70), narrative:clean(scene.text, 1000), lastLine:clean(scene.line, 300), recentEvents:(s.history || []).slice(-8), inventory:(s.inventory || []).slice(0,15),
              speakingTo:target,storyDialogue:storyHistory,playerClaimsAreUnverified:true},
            history:fullHistory, message, audience:tlsAudience()
          })
        });
        result = await response.json().catch(() => ({}));
        if (!response.ok || !clean(result.reply)) throw Error(result.error || 'Online character AI unavailable.');
      } else {
        if (!window.TLSOfflineAI?.generate) throw Error('Offline AI is not available on this device.');
        const ageGuide = tlsAudience()?.age < 18 ? 'Use age-appropriate, non-explicit language.' : 'Keep all responses non-explicit.';
        const system = 'You are ' + target + ' in an original anime story, with the SAME personality as earlier scenes. Reply in 1–2 natural sentences. Address the latest question, accusation or request specifically. Do not take extra actions, complete an entire sequence, invent events, accept claims without proof, tease generically or change the subject. ' + ageGuide;
        const context = 'World: ' + w.title + '\nGenre: ' + w.genre + '\nSetting: ' + clean(scene.label, 130) +
          '\nCurrent story: ' + clean(scene.text, 900) + '\nPrevious dialogue: ' + clean(scene.line, 220) +
          '\nKnown conversations: ' + clean(charHistory, 2000) + '\nPlayer: ' + message + '\n' + target + ':';
        const generated = tlsParseGeneratedText(await TLSOfflineAI.generate(tlsLocalChatPrompt(system, context), 110));
        if (!clean(generated)) throw Error('The local model returned an empty reply.');
        result = {reply:generated};
      }
      // A delayed response must never be inserted into another save slot.
      if (safeState() !== s || (typeof activeSlotId !== 'undefined' && activeSlotId !== slot)) return;
      const reply = conciseReply(result.reply);
      rememberTurn(s, 'assistant', reply, target);
      trackPerson(s, target, reply);
      saveProgress();
      if (selectedCharacter() === target) {
        renderChat();
        drawSuggestions(result.suggestedReplies || ['Tell me more', 'What should we do next?', 'Let’s investigate']);
      }
      if (status) status.textContent = 'Conversation saved to this adventure.';
      window.dispatchEvent(new CustomEvent('tls-v27-chat', {detail:{role:'character', speaker:target, text:reply, story:String(w.id), scene:String(s.scene)}}));
      if (typeof voicePrefs !== 'undefined' && voicePrefs.autoDialogue) speakNaturally(reply, 'conversational');
    } catch (error) {
      if (safeState() === s && status) status.textContent = clean(error?.message || 'AI unavailable', 180) + ' Your message is saved; try again when AI is ready.';
    } finally {
      sendButton.disabled = false;
    }
  }
  if (sendButton) sendButton.onclick = () => sendMessage(chatInput?.value || '');
  // The original Enter handler clicks this button, so it now uses the new chat flow too.
  if (window.TLSGameConversation) window.TLSGameConversation.send = sendMessage;

  function renderPeople() {
    const area = byId('drawerBody'), s = safeState();
    if (!area || !s) return;
    area.replaceChildren();
    area.append(node('h3', '', 'People in your story'));
    area.append(node('p', 'tls-section-note', 'Open a conversation to learn more. Your chats are remembered in this save.'));
    const contacts = characterNames();
    contacts.forEach(name => {
      const row = node('div', 'tls-card');
      const person = (s.relationships || []).find(p => p?.name === name);
      row.append(node('strong', '', name), node('p', 'tls-section-note', person?.conversations ? (person.conversations + ' conversation' + (person.conversations === 1 ? '' : 's') + ' · Last reply: ' + clean(person.lastReply, 120)) : 'You have not spoken with this character yet.'));
      const button = node('button', 'btn', 'Chat with ' + name);
      button.type = 'button';
      button.onclick = () => {
        s.chatTarget = name;saveProgress();closeDrawer();updateCharacters();setMode('chat');renderChat();
      };
      row.append(button);area.append(row);
    });
  }
  // Existing drawer navigation remains in charge of inventory/character/journal.
  const formerRenderDrawer = renderDrawer;
  renderDrawer = function (...args) {
    formerRenderDrawer(...args);
    if (activeDrawerPanel === 'relationships') renderPeople();
  };
  const menuBtn = byId('gameMenuBtn');
  menuBtn?.addEventListener('click', () => { activeDrawerPanel = 'relationships';renderDrawer(); });
  const drawerContent = document.querySelector('#gameDrawer .tls-drawer-content');
  if (drawerContent && !drawerContent.querySelector('.tls64-drawer-actions')) {
    const actions = node('div', 'tls64-drawer-actions');
    const options = [['▶ Listen', 'speakBtn'], ['✦ AI next beat', 'aiBtn'], ['⚙ Settings', 'settingsBtn']];
    options.forEach(([label,id]) => {
      const btn = node('button', 'btn', label);btn.type='button';
      btn.onclick = () => {closeDrawer();byId(id)?.click();};
      actions.append(btn);
    });
    drawerContent.insertBefore(actions, nav);
  }
  const modal = byId('settingsModal');
  if (modal) {
    const advanced = node('details', 'tls64-advanced-settings');
    advanced.append(node('summary', '', 'Advanced setup, updates & admin'));
    const wrap = node('div', '');
    advanced.append(wrap);
    const admin = modal.querySelector('.tls-v28-admin-settings');
    const model = modal.querySelector('.tls-v28-model-settings');
    const update = byId('tlsOpenUpdateSettings')?.closest('.panel');
    [admin,model,update].forEach(section => {if (section) wrap.append(section);});
    modal.querySelector('.settings-card')?.append(advanced);
  }
  const sync = () => {
    if (!document.body.classList.contains('playing')) {
      // Calling classList.remove() when the class is already absent can still
      // fire a MutationObserver record, creating an endless callback loop on
      // the home/loading screen and starving its timers and click handlers.
      if (document.body.classList.contains('tls64-chat-view')) {
        document.body.classList.remove('tls64-chat-view');
      }
      return;
    }
    updateCharacters();
    setMode(safeState()?.tls64Mode === 'chat' ? 'chat' : 'story', false);
  };
  new MutationObserver(sync).observe(document.body, {attributes:true, attributeFilter:['class']});
  new MutationObserver(() => {if (document.body.classList.contains('playing')) updateCharacters();})
    .observe(byId('speaker'), {childList:true, characterData:true, subtree:true});
  sync();
  window.TLSV64Conversation = {send:sendMessage, setMode, renderChat, version:'6.4.1'};
})();
