(() => {
  // Columns match the five career cards. Rotate their display order each round.
  const rounds = [
    ['Your class is building a model town. Which part do you want?',
      'Map the pipes hidden under the streets.', 'Fit the pipe sections together.',
      'Use a camera to inspect hard-to-see spots.', 'Track how much water the town uses.',
      'Organize the team and plan the day.'],
    ['Which challenge sounds the most fun?',
      'Follow clues on a treasure map.', 'Make a marble roll down a track you built.',
      'Spot tiny differences in two pictures.', 'Figure out why a graph suddenly changed.',
      'Help a group finish a project on time.'],
    ['A new park needs drinking fountains. What would you ask first?',
      'Which buried lines cross the park?', 'What parts will fit together?',
      'Can we see inside the old drain?', 'Will there be enough water on busy days?',
      'Who needs to be there before work starts?'],
    ['Which school project would you show a friend?',
      'A map I drew from landmarks.', 'A working model I built by hand.',
      'A video with notes on what I spotted.', 'An experiment with readings I compared.',
      'A group project I helped everyone finish.'],
    ['You get to interview a utility crew. What do you want to learn?',
      'How do you find a pipe you can’t see?', 'How do you get a joint to seal?',
      'How can you tell a root from a crack on screen?', 'Why does water pressure change during the day?',
      'What do you do when the plan falls apart?']
  ];
  const byId = id => document.getElementById(id);
  const panel = byId('career-play');
  const cards = [...byId('roles').querySelectorAll('.path')];
  const choices = [];
  const back = byId('back'), next = byId('next'), question = byId('question');
  let index = 0;

  function draw(moveFocus = true) {
    const done = index === rounds.length;
    byId('step').textContent = done ? 'Your results' : `Question ${index + 1} of ${rounds.length}`;
    panel.querySelector('progress').value = choices.length;
    back.disabled = index === 0;
    next.disabled = !done && choices[index] === undefined;
    next.textContent = done ? 'Start over' : index === rounds.length - 1 ? 'See my results' : 'Next';
    const answers = byId('answers'), result = byId('result');
    answers.replaceChildren();
    result.replaceChildren();
    if (done) {
      const points = cards.map((_, i) => choices.filter(v => v === i).length);
      const best = Math.max(...points);
      const winners = cards.filter((_, i) => points[i] === best);
      question.textContent = winners.length === 1 ? 'A career to explore' : 'Your interests overlap';
      const note = document.createElement('p');
      note.textContent = winners.length === 1 ? `${best} of your choices point to this job.` :
        `These jobs tied with ${best} of your five choices each. Try the activities and compare.`;
      result.append(note, ...winners.map(card => card.cloneNode(true)));
    } else {
      question.textContent = rounds[index][0];
      cards.forEach((_, slot) => {
        const role = (slot + index) % cards.length;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = rounds[index][role + 1];
        button.setAttribute('aria-pressed', choices[index] === role);
        button.addEventListener('click', () => {
          choices[index] = role;
          for (const item of answers.children) item.setAttribute('aria-pressed', item === button);
          panel.querySelector('progress').value = choices.length;
          next.disabled = false;
        });
        answers.append(button);
      });
    }
    if (moveFocus) {
      question.focus({preventScroll:true});
      panel.scrollIntoView({block:'start'});
    }
  }
  back.addEventListener('click', () => { index--; draw(); });
  next.addEventListener('click', () => {
    if (index === rounds.length) {
      index = 0;
      choices.length = 0;
    } else index++;
    draw();
  });
  draw(false);
  byId('roles').open = false;
  panel.hidden = false;
})();
