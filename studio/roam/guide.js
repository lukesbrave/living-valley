// The pocket map uses the existing camera and walking actions. A visitor
// can change modes without reloading the scene or restarting the day.
export function bindGuide(actions, walking) {
  const open = document.querySelector('#guide-open');
  const guide = document.querySelector('#guide');
  open.addEventListener('click', () => {
    document.querySelector('#walk-label').textContent = walking() ? 'Fly up' : 'Walk here';
    guide.returnValue = '';
    guide.showModal();
  });
  guide.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const command = {KeyM: 'map', KeyJ: 'river', KeyF: 'walk', KeyR: 'replay'}[event.code];
    if (command) {
      event.preventDefault();
      guide.close(command);
    }
  });
  guide.addEventListener('click', event => {
    if (event.target === guide) guide.close('close');
  });
  guide.addEventListener('close', () => {
    const command = actions[guide.returnValue];
    if (command) {
      document.querySelector('#green').focus({preventScroll:true});
      command();
    }
  });
}
