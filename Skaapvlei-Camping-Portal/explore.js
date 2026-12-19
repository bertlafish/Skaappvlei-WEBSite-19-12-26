const journey = document.querySelector('.branch-journey');
const scroller = journey.querySelector('.branch-scroll');
const travel = scroller.querySelector('.branch-travel');
const picker = journey.querySelector('#branch-picker');
const ring = journey.querySelector('.branch-ring');
const detail = journey.querySelector('.branch-detail');
const cards = [...journey.querySelectorAll('.branch-card')];
const steps = [...journey.querySelectorAll('.branch-step')];
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

let selected = -1;
let frame = 0;
let distance = 0;
const middleLap = 4;

const branches = cards.map((card, index) => {
  const scene = card.querySelector('.branch-scene');
  const copy = card.querySelector('.branch-content');
  const button = document.createElement('button');
  button.className = 'branch-token';
  button.type = 'button';
  const name = copy.querySelector('h3').textContent;
  button.setAttribute('aria-label', name);
  picker.add(new Option(name, index));
  button.addEventListener('click', () => goToActivity(index));
  button.append(scene);
  ring.append(button);
  copy.hidden = true;
  detail.append(copy);
  return { button, scene, copy };
});

function wrap(index) {
  return ((index % branches.length) + branches.length) % branches.length;
}

function layout() {
  const position = distance ? scroller.scrollTop / distance : middleLap * branches.length;
  distance = Math.max(100, Math.round(scroller.clientHeight * .32));
  travel.style.height = `${middleLap * 2 * branches.length * distance}px`;
  scroller.scrollTop = position * distance;
  render();
}

function goTo(position) {
  scroller.scrollTo({
    top: position * distance,
    behavior: motion.matches ? 'instant' : 'smooth'
  });
}

function goToActivity(index) {
  const position = scroller.scrollTop / distance;
  const lap = Math.round((position - index) / branches.length);
  goTo(lap * branches.length + index);
}

function render() {
  frame = 0;
  let progress = scroller.scrollTop / distance;
  const lap = Math.floor(progress / branches.length);
  // Recenter by whole revolutions so the picture stays in the same position.
  if (lap < 1 || lap >= middleLap * 2 - 1) {
    progress += (middleLap - lap) * branches.length;
    scroller.scrollTop = progress * distance;
  }

  const nearest = Math.round(progress);
  const nextSelected = wrap(nearest);
  const position = motion.matches ? nearest : progress;

  branches.forEach(({ button }, index) => {
    const angle = (index - position) * 2 * Math.PI / branches.length;
    const side = Math.sin(angle);
    const depth = (1 + Math.cos(angle)) / 2;
    button.style.setProperty('--x', `${50 + 39 * side}%`);
    button.style.setProperty('--y', `${24 + 52 * depth}%`);
    button.style.setProperty('--scale', .40 + .60 * depth ** 2);
    button.style.setProperty('--light', .62 + .38 * depth);
    button.style.setProperty('--yaw', `${-27 * side}deg`);
    button.style.setProperty('--layer', 1 + Math.round(100 * depth));
  });

  if (selected === nextSelected) return;
  selected = nextSelected;
  branches.forEach(({ button, scene, copy }, index) => {
    const active = index === selected;
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('is-current', active);
    scene.classList.toggle('scene-playing', active);
    copy.hidden = !active;
  });
  picker.value = String(selected);
}

steps.forEach(step => step.addEventListener('click', () => {
  goTo(Math.round(scroller.scrollTop / distance) + Number(step.dataset.step));
}));
picker.addEventListener('change', () => goToActivity(Number(picker.value)));
ring.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  const index = branches.findIndex(({ button }) => button === event.target);
  if (index < 0) return;
  event.preventDefault();
  const next = branches[wrap(index + (event.key === 'ArrowLeft' ? -1 : 1))];
  next.button.focus({ preventScroll: true });
  next.button.click();
});
scroller.addEventListener('scroll', () => {
  if (!frame) frame = requestAnimationFrame(render);
}, { passive: true });
window.addEventListener('resize', layout);
motion.addEventListener('change', render);
journey.classList.add('ring-ready');
layout();
