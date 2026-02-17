import React, { useEffect, useRef } from 'react';
import { ChevronLeft } from 'lucide-react';
import { marked } from 'marked';

const markdown = `
# Automatisation des cartes d’itinéraire

## 1. Pointez ou insérez les coordonnées de votre bien.

## 2. Génération des itinéraires
Après avoir localisé votre bien sur la carte, les itinéraires vers les transports les plus proches s’affichent automatiquement.
- **Vous pouvez afficher ou masquer** chaque trajet via l’icône « œil » dans la légende ou **Choisir d’autres points de transport** pour générer de nouveaux itinéraires.

---

## 3. Rafraîchir
Actualisez la page pour générer la carte d’un autre bien.

## 4. What’s Next?
Si vous constatez une gare manquante, une information erronée, ou si vous souhaitez proposer l’ajout d’autres moyens de transport ou équipements de proximité,  
**merci de nous envoyer un message via le lien ci-dessous.**
`;

export default function InfoSidebar({ open, onClose }) {
  const contentRef = useRef(null);

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.innerHTML = marked.parse(markdown);
    }
  }, []);

  return (
    <aside
      className={`fixed inset-y-0 left-0 w-[400px] max-w-[90vw] bg-white shadow-2xl z-[1005] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden flex flex-col ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Header */}
      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <h2 className="text-sm font-extrabold text-slate-700 uppercase tracking-widest">
          Guide
        </h2>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
        <article
          ref={contentRef}
          className="prose prose-slate max-w-none"
        />
      </div>

      {/* Footer */}
      <div className="p-6 border-t border-slate-100 bg-slate-50/50">
        <a
          href="https://www.linkedin.com/in/karim-fahdi-36a38b380"
          target="_blank"
          rel="noopener noreferrer"
          className="block text-[10px] text-slate-400 text-center font-semibold uppercase tracking-widest hover:text-slate-600 transition-colors duration-300 cursor-pointer"
        >
          v2.5.0 • Developed by Fahdi Karim
        </a>
      </div>
    </aside>
  );
}
