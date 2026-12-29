import ConnectedNextSteps from '../components/ConnectedNextSteps';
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
        lead={pageCopy.lead || 'Probá gratis en modo invitado Dionaea Strike y Vivero Carnívoro sin registrarte, o iniciá sesión con Google o correo para guardar tu puntaje en el ranking.'}
      />
      <GamesSection showHeading={false} />
      <ConnectedNextSteps current="juegos" />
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
