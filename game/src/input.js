// Keyboard input for SPLICE. One keydown listener on the document;
// every key is handed to the game's action handlers, which decide what
// it means on the current screen.
//
//   ArrowLeft / ArrowRight  move the active row's cut
//   ArrowUp / ArrowDown     switch the active row (word A / word B)
//   Enter / Space           confirm: start, forge, next round, play again
//   M                       mute / unmute
export const ACTION_MOVE = 'move';
export const ACTION_SWITCH_ROW = 'switch-row';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_MUTE = 'mute';

export function createInput(actions) {
  function onKeyDown(event) {
    if (event.repeat) return;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        actions(ACTION_MOVE, -1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        actions(ACTION_MOVE, 1);
        break;
      case 'ArrowUp':
      case 'ArrowDown':
        event.preventDefault();
        actions(ACTION_SWITCH_ROW);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        actions(ACTION_CONFIRM);
        break;
      case 'm':
      case 'M':
        actions(ACTION_MUTE);
        break;
      default:
        break;
    }
  }

  document.addEventListener('keydown', onKeyDown);
  return {
    destroy() {
      document.removeEventListener('keydown', onKeyDown);
    },
  };
}
