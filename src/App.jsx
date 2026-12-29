import ContactSection from './components/ContactSection';
import HeroSection from './components/HeroSection';
import HomeHighlights from './components/HomeHighlights';
import StoreLayout from './components/StoreLayout';

export default function App() {
  return (
    <StoreLayout currentPage="inicio">
      {({ products, cartQuantities, onAdd, onQuantityChange, onOpenCart }) => (
        <>
          <HeroSection />
          <HomeHighlights
            products={products}
            cartQuantities={cartQuantities}
            onAdd={onAdd}
            onQuantityChange={onQuantityChange}
            onOpenCart={onOpenCart}
          />
          <ContactSection showLocalService={false} />
        </>
      )}
    </StoreLayout>
  );
}
