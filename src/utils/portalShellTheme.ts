const SHELL_SELECTOR = '.student-shell, .tutor-shell, .parent-shell, .admin-shell'

export function readPortalShellTheme(): 'light' | 'dark' {
  const shell = document.querySelector(SHELL_SELECTOR)
  return shell?.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
}
