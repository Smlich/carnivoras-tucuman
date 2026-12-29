import ConnectedNextSteps from '../components/ConnectedNextSteps';
import GallerySection from '../components/GallerySection';
import PageBanner from '../components/PageBanner';
import StoreLayout from '../components/StoreLayout';
import { useSiteContent } from '../context/SiteContentContext';

function ViveroPageContent() {
  const { settings } = useSiteContent();
  const pageCopy = settings.pages?.vivero || {};

  return (
    <>
      <PageBanner
        currentLabel={settings.navLabels?.vivero || 'Vivero'}
        eyebrow={pageCopy.eyebrow || 'Álbum del vivero'}
        title={<>{pageCopy.titlePrefix || 'De nuestro vivero,'} <em>{pageCopy.titleEmphasis || 'sin filtros.'}</em></>}
        lead={pageCopy.lead || 'Fotografías originales tomadas mientras cultivamos y observamos cada ejemplar en Tucumán. Tocá cualquier foto para ampliarla.'}
      />
      <GallerySection defaultExpanded showHeading={false} />
      <ConnectedNextSteps current="vivero" />
    </>
  );
}

export default function ViveroPage() {
  return (
    <StoreLayout currentPage="vivero">
      <ViveroPageContent />
    </StoreLayout>
  );
}
