(() => {
  // Each job appears once per question. Match by stable ID, independent of card order.
  const rounds = [
    ['Your class is building a model town. Which part do you want?',
      ['Map the streets and plan where pipes go.', 'locator survey engineer'],
      ['Build the roads and fit the pipe sections together.', 'pipe equipment welder'],
      ['Look for small problems in the finished model.', 'camera inspector meter'],
      ['Figure out how to keep water moving and organize repairs.', 'water sewer foreman'],
      ['Plan what each team needs and what it will cost.', 'manager super estimate']],
    ['Which school challenge would you enjoy most?',
      ['Compare a finished model with its drawing.', 'inspector pipe survey'],
      ['Organize three teams for a school event.', 'foreman manager super'],
      ['Use a remote control to finish an obstacle course.', 'equipment camera sewer'],
      ['Compare measurements and work out a missing number.', 'water engineer estimate'],
      ['Use a handheld tool to do precise work.', 'welder locator meter']],
    ['You get to interview a crew. What do you ask?',
      ['How do you trace a problem you can’t see?', 'locator camera sewer'],
      ['How do you explain unexpected changes to customers?', 'meter water manager'],
      ['How do you decide where to put a machine or a pipe?', 'equipment pipe foreman'],
      ['How do you check whether a joint meets the plan?', 'welder inspector engineer'],
      ['How do measurements help you plan tomorrow’s work?', 'survey estimate super']],
    ['Pick a project to show your friends.',
      ['A drawing that shows how all the pieces fit.', 'pipe engineer estimate'],
      ['A log of readings that helped me solve a mystery.', 'water meter camera'],
      ['A map showing which areas need a crew first.', 'locator sewer super'],
      ['A video showing how people use tools and machines safely.', 'equipment welder foreman'],
      ['A report comparing the original plan with what got built.', 'survey inspector manager']],
    ['Which part of a new school project sounds most satisfying?',
      ['Keeping several jobs on schedule when plans change.', 'super manager foreman'],
      ['Getting a tricky measurement or a joint just right.', 'welder pipe survey'],
      ['Spotting something easy to miss before it causes trouble.', 'inspector camera locator'],
      ['Solving a problem with a machine, pump or electronic reader.', 'equipment sewer meter'],
      ['Using numbers to decide how much the school needs.', 'estimate water engineer']]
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
      const points = cards.map(card => choices.reduce((total, slot, round) => {
        const jobs = rounds[round][slot + 1][1].split(' ');
        return total + Number(jobs.includes(card.dataset.job));
      }, 0));
      const best = Math.max(...points);
      const winners = cards.filter((_, i) => points[i] === best);
      question.textContent = winners.length === 1 ? 'A career to explore' : 'Your interests overlap';
      const note = document.createElement('p');
      note.textContent = winners.length === 1 ? `${best} of your choices point to this job.` :
        `These jobs tied with ${best} of your five choices each. Try the activities and compare.`;
      result.append(note);
      for (const card of winners) {
        const copy = card.cloneNode(true);
        if (winners.length <= 2) {
          result.append(copy);
          continue;
        }
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = card.querySelector('h3').textContent;
        details.append(summary, copy);
        result.append(details);
      }
    } else {
      question.textContent = rounds[index][0];
      rounds[index].slice(1).forEach(([label], slot) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.setAttribute('aria-pressed', choices[index] === slot);
        button.addEventListener('click', () => {
          choices[index] = slot;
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
