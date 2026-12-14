const rootElement = document.getElementById('care-doctor-root');

if (rootElement) {
  let mounted = false;

  const mountAssistant = async () => {
    if (mounted) return;
    mounted = true;
    const [{ StrictMode, createElement }, { createRoot }, { default: CareDoctorAssistant }] = await Promise.all([
      import('react'),
      import('react-dom/client'),
      import('../components/CareDoctorAssistant'),
    ]);
    createRoot(rootElement).render(
      createElement(StrictMode, null, createElement(CareDoctorAssistant)),
    );
  };

  if (window.location.hash === '#doctor-ia' || typeof IntersectionObserver !== 'function') {
    mountAssistant();
  } else {
    const onHashChange = () => {
      if (window.location.hash === '#doctor-ia') {
        observer.disconnect();
        window.removeEventListener('hashchange', onHashChange);
        mountAssistant();
      }
    };

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      window.removeEventListener('hashchange', onHashChange);
      mountAssistant();
    }, { rootMargin: '500px' });

    observer.observe(rootElement);
    window.addEventListener('hashchange', onHashChange);
  }
}
