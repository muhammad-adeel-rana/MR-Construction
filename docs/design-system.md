# Design

The public site takes visual cues from the [Estaymart preview](https://jiro.build/templates/real-estate-construction/luxury-residential-properties-website-estaymart). The implementation uses original React components, styling and imagery. The service catalogue replaces property listings, and the concept images stay separate from published work.

Use app/style.css for the warm ivory, espresso and bronze palette. Inter provides the uppercase hero and Manrope supports the editorial sections. Noto Naskh Arabic and logical spacing support right-to-left text. Check both languages at 320, 390, 768, 1024 and 1440 pixels.

The hero uses a pointer-controlled light mask over an original hillside illustration. Keep the sky clear on the left and the building on the right when replacing that image. A custom CMS hero gets a separate contrast overlay. The structure thumbnail loads the R3F model on demand. CSS controls the birds, headline entrance and 25-tile image transitions. GSAP ScrollTrigger is loaded near the introduction to animate the services and process. Respect reduced motion and keep text usable without WebGL.

The room section is a draggable wide image with keyboard and button controls. It has defined left and right edges. It is an illustrative panorama, not a measured or photographed property tour. Replace the source with a properly stitched spherical panorama before advertising full 360-degree coverage.

Interior routes share app/inner.css and components/Inner.tsx. The service directory uses numbered photographs. ProcessGallery pairs construction stages with changing illustrations. Work handles the featured portfolio, category controls and expanded preview. The contact, estimate, quotation and client login routes use split editorial panels that stack on mobile. Keep the homepage design catalogue images distinct from the hero, previews, service directory, panorama and footer.
