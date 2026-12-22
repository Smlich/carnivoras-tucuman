import GamesSection from '../components/GamesSection';
import PageBanner from '../components/PageBanner';
import StoreLayout from '../components/StoreLayout';
import { useSiteContent } from '../context/SiteContentContext';

function JuegosPageContent() {
  const { settings } = useSiteContent();
  const pageCopy = settings.pages?.juegos || {};

  return (
    <>
      <PageBanner
        currentLabel={settings.navLabels?.juegos || 'Juegos'}
        eyebrow={pageCopy.eyebrow || 'Beneficio para clientes'}
        title={<>{pageCopy.titlePrefix || 'Juegos gratis del'} <em>{pageCopy.titleEmphasis || 'vivero.'}</em></>}
        lead={pageCopy.lead || 'Ingresá con Google o correo electrónico para jugar gratis en línea a Dionaea Strike y Vivero Carnívoro y competir en el ranking.'}
      />
      <GamesSection showHeading={false} />
    </>
  );
}

export default function JuegosPage() {
  return (
    <StoreLayout currentPage="juegos">
      <JuegosPageContent />
    </StoreLayout>
  );
}
