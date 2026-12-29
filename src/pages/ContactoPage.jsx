import ConnectedNextSteps from '../components/ConnectedNextSteps';
import ContactSection from '../components/ContactSection';
import PageBanner from '../components/PageBanner';
import StoreLayout from '../components/StoreLayout';
import { useSiteContent } from '../context/SiteContentContext';

function ContactoPageContent() {
  const { settings } = useSiteContent();
  const pageCopy = settings.pages?.contacto || {};

  return (
    <>
      <PageBanner
        currentLabel={settings.navLabels?.contacto || 'Contacto'}
        eyebrow={pageCopy.eyebrow || 'Atención personalizada'}
        title={<>{pageCopy.titlePrefix || 'Hablemos directo sobre'} <em>{pageCopy.titleEmphasis || 'tu planta.'}</em></>}
        lead={pageCopy.lead || 'Coordinamos stock, entrega en Tucumán y asesoramiento de cuidados para que tu carnívora crezca sana desde el primer día.'}
      />
      <ContactSection showHeading={false} showShortcuts />
      <ConnectedNextSteps current="contacto" />
    </>
  );
}

export default function ContactoPage() {
  return (
    <StoreLayout currentPage="contacto">
      <ContactoPageContent />
    </StoreLayout>
  );
}
