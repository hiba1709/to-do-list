"use strict";

// ===== Clés utilisées dans localStorage =====
const CLE_TACHES = "todo-taches";
const CLE_THEME = "todo-theme";

// ===== Éléments de la page =====
const formulaire = document.getElementById("formulaire");
const saisie = document.getElementById("saisie");
const erreur = document.getElementById("erreur");
const liste = document.getElementById("liste");
const messageVide = document.getElementById("vide");
const compteur = document.getElementById("compteur");
const barre = document.getElementById("barre");
const boutonEffacer = document.getElementById("effacer");
const boutonTheme = document.getElementById("bouton-theme");
const boutonsFiltre = document.querySelectorAll("[data-filtre]");

// ===== État de l'application =====
let taches = chargerTaches(); // chaque tâche : { id, texte, terminee }
let filtre = "toutes";

// ===== Sauvegarde et chargement =====
function lire(cle) {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null; // stockage bloqué par le navigateur
  }
}

function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    erreur.textContent = "Impossible de sauvegarder dans ce navigateur.";
  }
}

function chargerTaches() {
  try {
    const donnees = JSON.parse(lire(CLE_TACHES));
    return Array.isArray(donnees) ? donnees : [];
  } catch {
    return []; // données illisibles : on repart d'une liste vide
  }
}

function sauvegarder() {
  ecrire(CLE_TACHES, JSON.stringify(taches));
}

// Enregistre puis réaffiche : appelée après chaque changement
function actualiser(idNouvelle) {
  sauvegarder();
  afficher(idNouvelle);
}

// ===== Actions sur les tâches =====
function ajouterTache(texte) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  taches.unshift({ id, texte, terminee: false });
  if (filtre === "terminees") changerFiltre("toutes"); // pour voir la nouvelle tâche
  actualiser(id);
}

function basculerTache(id) {
  taches = taches.map(t => (t.id === id ? { ...t, terminee: !t.terminee } : t));
  actualiser();
  // Garder le focus clavier sur la case cochée
  const caseACocher = liste.querySelector(`[data-id="${id}"] input`);
  if (caseACocher) caseACocher.focus();
}

function supprimerTache(id) {
  taches = taches.filter(t => t.id !== id);
  actualiser();
}

// Remplace le texte par un champ de saisie
function modifierTache(id) {
  const element = liste.querySelector(`[data-id="${id}"]`);
  const span = element && element.querySelector(".texte");
  if (!span) return; // déjà en cours de modification

  const tache = taches.find(t => t.id === id);
  const champ = document.createElement("input");
  champ.type = "text";
  champ.className = "champ-edition";
  champ.maxLength = 120;
  champ.value = tache.texte;
  champ.setAttribute("aria-label", "Modifier la tâche");
  span.replaceWith(champ);
  champ.focus();
  champ.select();

  let fini = false;
  function terminer(enregistrer) {
    if (fini) return;
    fini = true;
    const nouveauTexte = champ.value.trim();
    // Un texte vide est refusé : on conserve l'ancien
    if (enregistrer && nouveauTexte) tache.texte = nouveauTexte;
    actualiser();
  }

  champ.addEventListener("keydown", e => {
    if (e.key === "Enter") terminer(true);
    if (e.key === "Escape") terminer(false);
  });
  champ.addEventListener("blur", () => terminer(true));
}

// ===== Affichage =====
function creerBouton(symbole, classe, description, action) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = `action ${classe}`;
  bouton.textContent = symbole;
  bouton.title = description;
  bouton.setAttribute("aria-label", description);
  bouton.addEventListener("click", action);
  return bouton;
}

function creerElement(tache, idNouvelle) {
  const li = document.createElement("li");
  li.className = "tache";
  li.dataset.id = tache.id;
  if (tache.terminee) li.classList.add("terminee");
  if (tache.id === idNouvelle) li.classList.add("nouvelle");

  const caseACocher = document.createElement("input");
  caseACocher.type = "checkbox";
  caseACocher.checked = tache.terminee;
  caseACocher.setAttribute("aria-label", `Terminer : ${tache.texte}`);
  caseACocher.addEventListener("change", () => basculerTache(tache.id));

  const texte = document.createElement("span");
  texte.className = "texte";
  texte.textContent = tache.texte; // textContent empêche l'injection de HTML
  texte.addEventListener("dblclick", () => modifierTache(tache.id));

  li.append(
    caseACocher,
    texte,
    creerBouton("✎", "modifier", "Modifier la tâche", () => modifierTache(tache.id)),
    creerBouton("✕", "supprimer", "Supprimer la tâche", () => supprimerTache(tache.id))
  );
  return li;
}

function afficher(idNouvelle) {
  const visibles = taches.filter(t => {
    if (filtre === "actives") return !t.terminee;
    if (filtre === "terminees") return t.terminee;
    return true;
  });

  liste.replaceChildren(...visibles.map(t => creerElement(t, idNouvelle)));

  const restantes = taches.filter(t => !t.terminee).length;
  const terminees = taches.length - restantes;

  compteur.textContent = `${restantes} ${restantes > 1 ? "tâches restantes" : "tâche restante"}`;
  barre.style.width = taches.length ? `${(terminees / taches.length) * 100}%` : "0";
  boutonEffacer.hidden = terminees === 0;

  const messages = {
    toutes: "Aucune tâche. Ajoutez-en une !",
    actives: "Aucune tâche active. Bravo ! 🎉",
    terminees: "Aucune tâche terminée pour le moment."
  };
  messageVide.textContent = messages[filtre];
  messageVide.hidden = visibles.length > 0;
}

function changerFiltre(nouveauFiltre) {
  filtre = nouveauFiltre;
  boutonsFiltre.forEach(b => b.setAttribute("aria-pressed", b.dataset.filtre === filtre));
  afficher();
}

// ===== Thème clair / sombre =====
function appliquerTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

// ===== Événements =====
formulaire.addEventListener("submit", e => {
  e.preventDefault(); // empêche le rechargement de la page
  const texte = saisie.value.trim();

  if (!texte) { // refuser une tâche vide (ou faite d'espaces)
    erreur.textContent = "Veuillez saisir une tâche avant d'ajouter.";
    saisie.classList.remove("secouer");
    void saisie.offsetWidth; // relance l'animation
    saisie.classList.add("secouer");
    saisie.focus();
    return;
  }

  erreur.textContent = "";
  saisie.value = "";
  ajouterTache(texte);
  saisie.focus();
});

saisie.addEventListener("input", () => (erreur.textContent = ""));

boutonsFiltre.forEach(b => b.addEventListener("click", () => changerFiltre(b.dataset.filtre)));

boutonEffacer.addEventListener("click", () => {
  taches = taches.filter(t => !t.terminee);
  actualiser();
});

boutonTheme.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "sombre" ? "clair" : "sombre";
  appliquerTheme(theme);
  ecrire(CLE_THEME, theme);
});

// ===== Démarrage =====
appliquerTheme(lire(CLE_THEME) || "clair");
document.getElementById("date").textContent =
  new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
afficher();
