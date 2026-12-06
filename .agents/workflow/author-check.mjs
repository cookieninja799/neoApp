// The commit author rule. With no `author` in .agents/workflow/config.json the guardrail is off and every
// check passes. A bare `git commit --amend` matches the shared deny `git commit *--am*`; the `-c` form does not.
import { AUTHOR_EMAIL, AUTHOR_NAME, USER_AUTHOR } from './settings.mjs';

export { USER_AUTHOR };

export const AUTHOR_AMEND = USER_AUTHOR
  ? `git -c user.name="${AUTHOR_NAME}" -c user.email="${AUTHOR_EMAIL}" commit --amend --no-edit --author="${USER_AUTHOR}"`
  : null;

/** `Name <email>` from a `git log` line or from `git var GIT_AUTHOR_IDENT` (`Name <email> <time> <zone>`). */
export function commitAuthor(ident) {
  const match = /^(.*?<[^>]*>)/.exec(String(ident).trim());
  return (match && match[1]) || String(ident).trim() || '(unknown)';
}

/**
 * Commits ahead of the remote by an author other than the user. `authors` are those commits' author lines
 * (empty when none are ahead). Returns the refusal, which names the amend, or null when every author is the
 * user or the guardrail is off.
 * @param {string[]} authors
 * @returns {string | null}
 */
export function authorRefusal(authors) {
  if (!USER_AUTHOR) return null;
  const foreign = [];
  for (const ident of authors) {
    const author = commitAuthor(ident);
    if (author !== USER_AUTHOR && !foreign.includes(author)) foreign.push(author);
  }
  if (!foreign.length) return null;
  return `Amend each commit ahead of the remote with ${AUTHOR_AMEND}. This one names ${foreign.join(', ')}.`;
}
