function initSoulBarrier() {
  const button = document.querySelector('[data-soul-barrier-btn]');
  if (!button) return;

  const label = button.querySelector('[data-soul-barrier-btn-label]');
  const statusBanner = document.querySelector('[data-soul-barrier-status]');
  const root = document.body;

  const setActiveState = (isActive) => {
    button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    root.dataset.soulBarrier = isActive ? 'active' : 'idle';

    if (label) {
      label.textContent = isActive ? 'Soul Barrier +15 activo' : 'Activar Soul Barrier';
    }

    if (statusBanner) {
      statusBanner.hidden = !isActive;
    }
  };

  button.addEventListener('click', () => {
    const isCurrentlyActive = button.getAttribute('aria-pressed') === 'true';
    setActiveState(!isCurrentlyActive);
  });
}

function initEvolutionTree() {
  const tablist = document.querySelector('[data-evolution-tablist]');
  if (!tablist) return;

  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  if (tabs.length === 0) return;

  const activateTab = (nextTab, { focus = false } = {}) => {
    const targetPanelId = nextTab.getAttribute('aria-controls');

    for (const tab of tabs) {
      const selected = tab === nextTab;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.setAttribute('tabindex', selected ? '0' : '-1');

      const panelId = tab.getAttribute('aria-controls');
      if (panelId) {
        const panel = document.getElementById(panelId);
        if (panel) {
          panel.hidden = panelId !== targetPanelId;
        }
      }
    }

    if (focus) {
      nextTab.focus();
    }
  };

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      activateTab(tab, { focus: false });
    });

    tab.addEventListener('keydown', (event) => {
      const currentIndex = tabs.indexOf(tab);
      if (currentIndex === -1) return;

      let nextIndex = null;
      if (event.key === 'ArrowRight') {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (event.key === 'ArrowLeft') {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabs.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabs[nextIndex], { focus: true });
      }
    });
  }
}

initSoulBarrier();
initEvolutionTree();
