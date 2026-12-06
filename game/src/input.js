// Keyboard input for SPLICE. One keydown listener on the document;
// every key is handed to the game's action handlers, which decide what
// it means on the current screen.
//
//   ArrowLeft / ArrowRight  move the active row's cut (key repeat allowed)
//   ArrowDown / ArrowUp     switch the active row: Down to word B, Up to A
//   Enter / Space           confirm: start, forge, next round, play again
//   ? / / / Escape          help overlay (pauses the round)
//   R                       reset the cuts to the round's defaults
//   M                       mute / unmute
export const ACTION_MOVE = 'move';
export const ACTION_SWITCH_ROW = 'switch-row';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_MUTE = 'mute';
export const ACTION_HELP = 'help';
export const ACTION_RESET = 'reset';

export function createInput(actions) {
  function onKeyDown(event) {
    // Held keys repeat only for the cut-move arrows: holding Left or
    // Right walks the seam, but holding Up or Down must not flicker
    // the active row, and holding Enter must not double-forge.
    if (event.repeat && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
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
        event.preventDefault();
        actions(ACTION_SWITCH_ROW, -1);
        break;
      case 'ArrowDown':
        event.preventDefault();
        actions(ACTION_SWITCH_ROW, 1);
        break;
      case 'Enter':
      case ' ':
        // If a button has focus, let the browser fire its native click
        // instead of the game's confirm action. A tile sets its cut, FORGE
        // forges, mute mutes, help opens help, NEXT advances — the right
        // thing for that button. Swallowing the key here used to forge
        // even when the player had Tabbed to mute or help and pressed
        // Space expecting the button, which cost them a failed forge.
        if (event.target instanceof HTMLButtonElement) break;
        event.preventDefault();
        actions(ACTION_CONFIRM);
        break;
      case '?':
      case '/':
      case 'Escape':
        event.preventDefault();
        actions(ACTION_HELP);
        break;
      case 'm':
      case 'M':
        actions(ACTION_MUTE);
        break;
      case 'r':
      case 'R':
        actions(ACTION_RESET);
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
