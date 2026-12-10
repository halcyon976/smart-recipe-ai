// Send AI requests to the private server routes and safely display their replies.
const csrfHeader = document.querySelector('meta[name="csrf-token"]')?.content || '';

async function readJsonResponse(response) {
  try {
    return await response.json();
  } catch {
    throw new Error('The server returned an unexpected response. Please wait a moment and try again.');
  }
}

const generator = document.querySelector('#generate');
if (generator) {
  generator.addEventListener('click', async () => {
    const input = document.querySelector('#ingredients');
    const output = document.querySelector('#recipe-result');
    if (!input.value.trim()) {
      input.focus();
      return;
    }

    generator.disabled = true;
    generator.textContent = 'Thinking…';
    output.textContent = '';

    try {
      const response = await fetch('/api/ai/generate-recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfHeader },
        body: JSON.stringify({ ingredients: input.value })
      });
      const recipe = await readJsonResponse(response);
      if (!response.ok) throw new Error(recipe.error || 'Recipe generation is unavailable right now.');
      if (recipe.error) {
        output.textContent = recipe.error;
        return;
      }

      if (recipe.mode === 'needs_more') {
        showSuggestion(recipe, output);
        return;
      }
      showRecipe(recipe, output);
    } catch (error) {
      output.textContent = error.message;
    } finally {
      generator.disabled = false;
      generator.textContent = '✨ Find a recipe';
    }
  });
}

function showSuggestion(recipe, output) {
  const title = document.createElement('h2');
  title.className = 'h4';
  title.textContent = `A dish to try: ${recipe.title}`;
  output.append(title);

  const explanation = document.createElement('p');
  explanation.textContent = recipe.explanation || 'This familiar recipe needs a couple more ingredients.';
  output.append(explanation);

  const heading = document.createElement('h3');
  heading.className = 'h6';
  heading.textContent = 'You would need';
  output.append(heading);

  const list = document.createElement('ul');
  recipe.missing_ingredients.forEach(item => {
    const row = document.createElement('li');
    row.textContent = item;
    list.append(row);
  });
  output.append(list);

  const note = document.createElement('p');
  note.className = 'text-muted small';
  note.textContent = 'Add these to your list of ingredients and try again to get the cooking instructions.';
  output.append(note);

  if (recipe.recipe_id) {
    const link = document.createElement('a');
    link.className = 'btn btn-outline-primary mt-2';
    link.href = `/recipes/${encodeURIComponent(recipe.recipe_id)}`;
    link.textContent = 'View this recipe';
    output.append(link);
  }
}

function showRecipe(recipe, output) {
  const title = document.createElement('h2');
  title.className = 'h4';
  title.textContent = recipe.title;
  output.append(title);

  const explanation = document.createElement('p');
  explanation.textContent = recipe.explanation || '';
  output.append(explanation);

  if (Array.isArray(recipe.unused_ingredients) && recipe.unused_ingredients.length) {
    const unusedHeading = document.createElement('h3');
    unusedHeading.className = 'h6';
    unusedHeading.textContent = 'Left out this time';
    output.append(unusedHeading);

    const unusedList = document.createElement('ul');
    recipe.unused_ingredients.forEach(item => {
      const row = document.createElement('li');
      row.textContent = item;
      unusedList.append(row);
    });
    output.append(unusedList);
  }

  const ingredientsHeading = document.createElement('h3');
  ingredientsHeading.className = 'h6';
  ingredientsHeading.textContent = `Ingredients · ${recipe.cooking_time} minutes`;
  output.append(ingredientsHeading);

  const ingredientsList = document.createElement('ul');
  (recipe.ingredients || []).forEach(item => {
    const row = document.createElement('li');
    row.textContent = item;
    ingredientsList.append(row);
  });
  output.append(ingredientsList);

  const stepsList = document.createElement('ol');
  (recipe.steps || []).forEach((step, index) => {
    const row = document.createElement('li');
    row.textContent = cleanStep(step, index);
    stepsList.append(row);
  });
  output.append(stepsList);

  if (recipe.recipe_id) {
    const link = document.createElement('a');
    link.className = 'btn btn-outline-primary mt-2';
    link.href = `/recipes/${encodeURIComponent(recipe.recipe_id)}`;
    link.textContent = 'Open full recipe';
    output.append(link);
  } else {
    const saveButton = document.createElement('button');
    saveButton.className = 'btn btn-outline-primary mt-2';
    saveButton.textContent = 'Save to My recipes';
    saveButton.addEventListener('click', () => saveRecipe(recipe));
    output.append(saveButton);
  }
}

function saveRecipe(recipe) {
  const form = document.createElement('form');
  form.method = 'post';
  form.action = '/ai/save-recipe';
  const fields = {
    _csrf: csrfHeader,
    title: recipe.title,
    cooking_time: recipe.cooking_time,
    difficulty: 'Easy',
    cuisine: 'AI generated',
    ingredients: recipe.ingredients.join('\n'),
    steps: recipe.steps.map(cleanStep).join('\n'),
    tags: 'AI generated'
  };

  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.append(input);
  });
  document.body.append(form);
  form.submit();
}

function cleanStep(step, index) {
  const number = index + 1;
  const prefix = new RegExp(`^\\s*${number}(?:[.)]\\s+|\\.${number}[.)]?\\s+)`);
  return String(step).replace(prefix, '');
}

const chatForm = document.querySelector('#chat-form');
if (chatForm) {
  const chatInput = document.querySelector('#chat-message');
  const sendButton = chatForm.querySelector('button');
  const handsFreeButton = document.querySelector('#handsfree-toggle');
  const stopHandsFreeButton = document.querySelector('#handsfree-stop');
  const voiceStatus = document.querySelector('#voice-status');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let handsFreeEnabled = false;
  let waitingForAnswer = false;
  let requestInProgress = false;
  let speaking = false;

  function setVoiceStatus(message) {
    if (voiceStatus) voiceStatus.textContent = message;
  }

  function startListening() {
    if (!handsFreeEnabled || waitingForAnswer || requestInProgress || speaking || !recognition) return;
    try {
      recognition.start();
    } catch (error) {
      if (error.name !== 'InvalidStateError') setVoiceStatus('Could not start the microphone. Check browser permissions and try again.');
    }
  }

  function listenAgainSoon() {
    window.setTimeout(startListening, 400);
  }

  if (handsFreeButton && stopHandsFreeButton && SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = navigator.language || 'en-US';

    recognition.onstart = () => setVoiceStatus('Listening… speak your cooking question.');
    recognition.onresult = event => {
      const transcript = event.results?.[event.resultIndex]?.[0]?.transcript?.trim();
      if (!transcript) {
        listenAgainSoon();
        return;
      }
      waitingForAnswer = true;
      chatInput.value = transcript;
      chatForm.requestSubmit();
    };
    recognition.onerror = event => {
      if (!handsFreeEnabled) return;
      const message = event.error === 'not-allowed'
        ? 'Microphone access was blocked. Allow it in your browser’s site settings, then try again.'
        : event.error === 'no-speech'
          ? 'I did not hear anything. Listening again…'
          : 'Speech recognition had a problem. Check your microphone and try again.';
      setVoiceStatus(message);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') stopHandsFree();
    };
    recognition.onend = () => {
      if (handsFreeEnabled && !waitingForAnswer && !requestInProgress && !speaking) listenAgainSoon();
    };

    handsFreeButton.addEventListener('click', () => {
      handsFreeEnabled = true;
      handsFreeButton.disabled = true;
      stopHandsFreeButton.disabled = false;
      setVoiceStatus('Starting microphone…');
      startListening();
    });
    stopHandsFreeButton.addEventListener('click', stopHandsFree);
  } else if (handsFreeButton) {
    handsFreeButton.disabled = true;
    if (stopHandsFreeButton) stopHandsFreeButton.disabled = true;
    setVoiceStatus('Voice input is not supported by this browser. You can still type questions.');
  }

  function stopHandsFree() {
    handsFreeEnabled = false;
    waitingForAnswer = false;
    speaking = false;
    if (recognition) {
      try { recognition.stop(); } catch { /* It may already be idle. */ }
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (handsFreeButton) handsFreeButton.disabled = false;
    if (stopHandsFreeButton) stopHandsFreeButton.disabled = true;
    setVoiceStatus('Hands-free is off.');
  }

  chatForm.addEventListener('submit', async event => {
    event.preventDefault();
    const input = chatInput;
    const log = document.querySelector('#chat-log');
    const button = sendButton;
    const message = input.value.trim();
    if (!message) return;

    requestInProgress = true;
    addBubble(log, message, 'user');
    input.value = '';
    button.disabled = true;
    button.textContent = 'Thinking…';
    const reply = addBubble(log, 'Cooking up an answer…', 'assistant');
    reply.classList.add('thinking');

    try {
      const response = await fetch('/api/ai/cooking-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfHeader },
        body: JSON.stringify({ message })
      });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(data.error || 'The assistant could not reply. Please try again.');
      reply.textContent = data.answer;
      if (handsFreeEnabled) speakAnswer(data.answer);
    } catch (error) {
      reply.textContent = error.message;
    } finally {
      reply.classList.remove('thinking');
      button.disabled = false;
      button.textContent = 'Send';
      requestInProgress = false;
      waitingForAnswer = false;
      if (handsFreeEnabled && !speaking) {
        setVoiceStatus('Listening again…');
        listenAgainSoon();
      }
    }
  });

  function speakAnswer(answer) {
    if (!handsFreeEnabled || !('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) {
      if (handsFreeEnabled) setVoiceStatus('Answer received. Voice playback is not supported; listening again…');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(answer);
    utterance.lang = navigator.language || 'en-US';
    utterance.onstart = () => {
      speaking = true;
      setVoiceStatus('Speaking the answer…');
    };
    utterance.onend = () => {
      speaking = false;
      if (handsFreeEnabled) {
        setVoiceStatus('Listening again…');
        listenAgainSoon();
      }
    };
    utterance.onerror = () => {
      speaking = false;
      if (handsFreeEnabled) {
        setVoiceStatus('Could not play the answer aloud. Listening again…');
        listenAgainSoon();
      }
    };
    window.speechSynthesis.speak(utterance);
  }
}

function addBubble(log, text, role) {
  const bubble = document.createElement('div');
  bubble.className = `chat-bubble ${role}`;
  bubble.textContent = text;
  log.append(bubble);
  log.scrollTop = log.scrollHeight;
  return bubble;
}
