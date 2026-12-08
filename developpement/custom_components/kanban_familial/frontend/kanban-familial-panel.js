var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=/* @__PURE__ */ new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,h=globalThis,ee=h.trustedTypes,te=ee?ee.emptyScript:``,ne=h.reactiveElementPolyfillSupport,g=(e,t)=>e,re={toAttribute(e,t){switch(t){case Boolean:e=e?te:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},ie=(e,t)=>!l(e,t),ae={attribute:!0,type:String,converter:re,reflect:!1,useDefault:!1,hasChanged:ie};Symbol.metadata??=Symbol(`metadata`),h.litPropertyMetadata??=/* @__PURE__ */ new WeakMap;var oe=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=ae){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??ae}static _$Ei(){if(this.hasOwnProperty(g(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(g(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(g(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=/* @__PURE__ */ new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=/* @__PURE__ */ new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=/* @__PURE__ */ new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=/* @__PURE__ */ new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?re:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?re:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??ie)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=/* @__PURE__ */ new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=/* @__PURE__ */ new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=/* @__PURE__ */ new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};oe.elementStyles=[],oe.shadowRootOptions={mode:`open`},oe[g(`elementProperties`)]=/* @__PURE__ */ new Map,oe[g(`finalized`)]=/* @__PURE__ */ new Map,ne?.({ReactiveElement:oe}),(h.reactiveElementVersions??=[]).push(`2.1.2`);var se=globalThis,ce=e=>e,le=se.trustedTypes,ue=le?le.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,de=`$lit$`,_=`lit$${Math.random().toFixed(9).slice(2)}$`,fe=`?`+_,pe=`<${fe}>`,me=document,he=()=>me.createComment(``),ge=e=>e===null||typeof e!=`object`&&typeof e!=`function`,_e=Array.isArray,ve=e=>_e(e)||typeof e?.[Symbol.iterator]==`function`,ye=`[ 	
\f\r]`,be=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,xe=/-->/g,Se=/>/g,v=RegExp(`>|${ye}(?:([^\\s"'>=/]+)(${ye}*=${ye}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),Ce=/'/g,we=/"/g,Te=/^(?:script|style|textarea|title)$/i,Ee=e=>(t,...n)=>({_$litType$:e,strings:t,values:n}),y=Ee(1),De=Ee(2),b=Symbol.for(`lit-noChange`),x=Symbol.for(`lit-nothing`),Oe=/* @__PURE__ */ new WeakMap,S=me.createTreeWalker(me,129);function ke(e,t){if(!_e(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return ue===void 0?t:ue.createHTML(t)}var Ae=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=be;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===be?c[1]===`!--`?o=xe:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=v):(Te.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=v):o=Se:o===v?c[0]===`>`?(o=i??be,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?v:c[3]===`"`?we:Ce):o===we||o===Ce?o=v:o===xe||o===Se?o=be:(o=v,i=void 0);let d=o===v&&e[t+1].startsWith(`/>`)?` `:``;a+=o===be?n+pe:l>=0?(r.push(s),n.slice(0,l)+de+n.slice(l)+_+d):n+_+(l===-2?t:d)}return[ke(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},je=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=Ae(t,n);if(this.el=e.createElement(l,r),S.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=S.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(de)){let t=u[o++],n=i.getAttribute(e).split(_),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?Fe:r[1]===`?`?Ie:r[1]===`@`?Le:Pe}),i.removeAttribute(e)}else e.startsWith(_)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(Te.test(i.tagName)){let e=i.textContent.split(_),t=e.length-1;if(t>0){i.textContent=le?le.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],he()),S.nextNode(),c.push({type:2,index:++a});i.append(e[t],he())}}}else if(i.nodeType===8){if(i.data===fe)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(_,e+1))!==-1;)c.push({type:7,index:a}),e+=_.length-1}}a++}}static createElement(e,t){let n=me.createElement(`template`);return n.innerHTML=e,n}};function C(e,t,n=e,r){if(t===b)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=ge(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=C(e,i._$AS(e,t.values),i,r)),t}var Me=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??me).importNode(t,!0);S.currentNode=r;let i=S.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new Ne(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new Re(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=S.nextNode(),a++)}return S.currentNode=me,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},Ne=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=x,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=C(this,e,t),ge(e)?e===x||e==null||e===``?(this._$AH!==x&&this._$AR(),this._$AH=x):e!==this._$AH&&e!==b&&this._(e):e._$litType$===void 0?e.nodeType===void 0?ve(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==x&&ge(this._$AH)?this._$AA.nextSibling.data=e:this.T(me.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=je.createElement(ke(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new Me(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=Oe.get(e.strings);return t===void 0&&Oe.set(e.strings,t=new je(e)),t}k(t){_e(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(he()),this.O(he()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=ce(e).nextSibling;ce(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},Pe=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=x,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(/* @__PURE__ */ new String),this.strings=n):this._$AH=x}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=C(this,e,t,0),a=!ge(e)||e!==this._$AH&&e!==b,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=C(this,r[n+o],t,o),s===b&&(s=this._$AH[o]),a||=!ge(s)||s!==this._$AH[o],s===x?e=x:e!==x&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===x?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},Fe=class extends Pe{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===x?void 0:e}},Ie=class extends Pe{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==x)}},Le=class extends Pe{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=C(this,e,t,0)??x)===b)return;let n=this._$AH,r=e===x&&n!==x||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==x&&(n===x||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Re=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){C(this,e)}},ze={M:de,P:_,A:fe,C:1,L:Ae,R:Me,D:ve,V:C,I:Ne,H:Pe,N:Ie,U:Le,B:Fe,F:Re};(0,se.litHtmlPolyfillSupport)?.(je,Ne),(se.litHtmlVersions??=[]).push(`3.3.3`);var Be=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new Ne(t.insertBefore(he(),e),e,void 0,n??{})}return i._$AI(e),i},Ve=globalThis,He=class extends oe{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Be(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return b}};He._$litElement$=!0,He.finalized=!0,Ve.litElementHydrateSupport?.({LitElement:He}),(0,Ve.litElementPolyfillSupport)?.({LitElement:He}),(Ve.litElementVersions??=[]).push(`4.2.2`);function Ue(e){return/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`d'${e}`:`de ${e}`}var w={titre:`Kanban familial`,colonnes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`En attente`,fait:`Fait`},colonnesCourtes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`Attente`,fait:`Fait`},indications:{idee:`à valider`},vues:{globale:`Globale`,projet:`Par projet`,personne:`Par personne`,mesTaches:`Mes tâches`,menu:`Vues`,choisir:`Vue affichée`,enregistrer:`Enregistrer la vue actuelle…`,nom:`Nom de la vue`,valider:`Enregistrer`,ouvrir:`Ouvrir`,epingler:`Épingler`,desepingler:`Désépingler`,supprimer:`Supprimer`,aucune:`Aucune vue enregistrée.`,nomVide:`Donnez un nom à la vue.`,nomLong:`40 caractères au plus.`,tropDeVues:`20 vues au plus : supprimez-en une d'abord.`,nonEnregistree:`Vue non enregistrée.`,fermer:`Fermer`},filtres:{groupe:`Filtres`,projets:`Projets`,personnes:`Personnes`,toutLeMonde:`Tout le monde`,regrouper:`Regrouper`,aucun:`Aucun`,projet:`Projet`,personne:`Personne`,rechercher:`Rechercher un ticket`,afficher:`Afficher`,tousLesProjets:`Tous les projets`,projetsDeLaCarte:e=>`Projet${e.length>1?`s`:``} : ${e.join(`, `)}`,couloirs:`Couloirs`,parPersonne:`Par personne`},carte:{prioritaire:`Prioritaire`,enRetard:`En retard`,aPrendre:`à prendre`,proposeePar:e=>`Proposée par ${e}`,ideeProposee:`Idée proposée`,relance:e=>`relance le ${e}`,aRelancer:e=>`à relancer depuis le ${e}`,faitLe:e=>`fait le ${e}`,avec:e=>`avec ${e}`,plus:e=>`+${e}`,projetInconnu:`Projet inconnu`,archive:`archivé`,envoi:`Envoi…`,ouvrir:e=>`${e} : ouvrir l'aperçu`},actions:{prendre:`Je m'en occupe`,prendreEcran:`C'est moi !`,rendre:`Je le rends`,rendreEcran:`Pas moi`,valider:`Valider`,ecarter:`Écarter`,go:`Go`,goLong:`Commencer`,fini:`Fini`,finiLong:`Marquer comme fait`,deplacerVers:`Déplacer vers…`,fermer:`Fermer`,annuler:`Annuler`},confirmation:{titre:`Écarter cette idée ?`,texte:`Elle sera archivée.`},attente:{titre:e=>`Mettre en attente : ${e}`,motif:`Motif`,exemple:`Plombier le 4 déc.`,relance:`Relancer le`,valider:`Mettre en attente`,motifObligatoire:`Le motif est obligatoire.`},apercu:{titre:`Aperçu du ticket`,projet:`Projet`,statut:`Statut`,assignes:`Responsables`,groupe:`Groupe`,priorite:`Priorité`,echeance:`Échéance`,attente:`En attente`,relance:`Relance`,etiquettes:`Étiquettes`,description:`Description`,creePar:e=>`Créé par ${e}`,creeParAutomatisation:`Créé par une automatisation`,aRelancer:`à relancer`,creeLe:e=>`Créé le ${e}`,majLe:e=>`Modifié le ${e}`,faitLe:e=>`Fait le ${e}`,priorites:{basse:`Basse`,normale:`Normale`,haute:`Haute`},groupeAPrendre:e=>`${e} · à prendre`,personne:`Personne`,disparu:`Ce ticket n'est plus sur le tableau.`},personne:{aPrendre:e=>`À prendre par le groupe ${e}`,aPrendreAide:`Le premier qui clique en devient responsable.`,aValider:`À valider`,rienAValider:`Rien à valider.`,ideeDe:e=>/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Idée d'${e}`:`Idée de ${e}`,enCours:(e,t)=>`${e} en cours sur ${t}`,resumePartie:{en_cours:e=>`${e} en cours`,a_faire:e=>`${e} à faire`,en_attente:e=>`${e} en attente`},aPrendreCouloir:e=>`${e} · à prendre`,sansResponsable:`Sans responsable`},projet:{onglets:`Projet affiché`,resume:(e,t)=>`${e} ticket${e>1?`s`:``} · ${t} idée${t>1?`s`:``} à valider`,avancement:`Avancement`,faits:(e,t)=>`${e} / ${t} faits`,aucun:`Aucun projet.`},mobile:{menu:`Menu de Home Assistant`,colonnes:`Colonnes`,vide:`Rien ici pour l'instant.`},compteur:(e,t)=>`${e} ticket${e>1?`s`:``} · Fait : ${t}`,faitsRecents:e=>`${e} derniers jours`,faitsTous:`tous`,indicationFait:e=>`${e} jours`,etat:{chargement:`Chargement du tableau…`,deconnecte:`Connexion perdue · reconnexion…`,indisponible:`Kanban indisponible`,nonCharge:`Le Kanban familial n'est pas chargé dans Home Assistant.`,sessionExpiree:`Session expirée : rechargez la page.`},bandeaux:{lectureSeule:`Lecture seule : votre compte n'est lié à aucun membre.`,lectureSeuleArchive:`Lecture seule : votre membre est archivé ; un parent peut le réactiver.`,sansMembre:`Vous n'êtes lié à aucun membre : « Mes tâches » n'est pas disponible.`,nouvelleVersion:`Une nouvelle version du Kanban est disponible.`,recharger:`Recharger`,protocole:`Version du serveur incompatible : rechargez la page.`},ecran:{quiEsTu:`Qui es-tu ?`,note:`Écran partagé : ce que tu fais ensuite est noté à ton nom.`,taches:e=>`${e} tâche${e>1?`s`:``}`,aucunEnfant:`Aucun enfant n'est encore enregistré. Un parent peut en ajouter dans les Paramètres.`,tuEs:e=>`Tu es ${e}`,pasMoi:`Ce n'est pas moi`},erreurs:{refusee:`Action refusée`,limite:`Limite atteinte`,conflitVersion:`Ticket modifié ailleurs`,conflitVersionTexte:`Ce ticket vient d'être modifié sur un autre écran. Il a été remis à jour : recommencez si besoin.`,impossible:`Action impossible`,introuvable:`Introuvable`,indisponible:`Kanban indisponible`,connexionPerdue:`Connexion perdue`,deplacementPerdu:`Le déplacement n'a pas été enregistré.`,actionPerdue:`L'action n'a pas été enregistrée.`,erreur:`Erreur`,inattendue:`Erreur inattendue.`,glissementAnnule:`Ce ticket vient d'être modifié sur un autre écran.`,limiteMessage:e=>`Limite atteinte : ${e} ticket${e>1?`s`:``} en cours au maximum.`},notifications:{fermer:`Fermer le message`,region:`Messages`,regionInfo:`Informations`},archives:{mot:`archivé`,mention:e=>`${e} (archivé)`},natures:{obligatoire:`Obligatoire`,coup_de_main:`Coup de main`,coupDeMainEtoile:`Coup de main ★`,choisiParUnParent:`choisie par un parent`,etoile:`Coup de main`,etoileTitre:`Coup de main : rapporte une étoile à l'enfant qui le finit`},creation:{nouveauTicket:`Nouveau ticket`,jaiUneIdee:`J'ai une idée`,plusColonne:e=>`Nouveau ticket dans ${e}`,ideeColonne:`Proposer une idée`,flottant:`Nouveau ticket`},fiche:{enregistrerCommeModele:`Enregistrer comme modèle`,titreFiche:`Ticket`,fermer:`Fermer la fiche`,titre:`Titre`,titreExemple:`Réparer la fuite du lavabo`,colonne:`Colonne`,motif:`En attente de quoi ? (obligatoire)`,motifExemple:`Plombier le 4 décembre`,relance:`Relancer le`,assignes:`Assigné à`,ouGroupe:`ou un groupe`,projet:`Projet`,archive:`archivé`,echeance:`Échéance`,heure:`Heure`,priorite:`Priorité`,nature:`Nature`,natureAide:`seul un coup de main rapporte une étoile à l'enfant qui le finit`,natureProjet:(e,t)=>`Prérempli avec celle du projet (${e} : ${t.toLowerCase()}). Réservé aux parents.`,natureIdee:`Valeur du projet, appliquée à la validation. Réservé aux parents.`,natureTicket:`Réservé aux parents.`,picto:`Picto`,pictoAide:`facultatif : à côté du titre sur les cartes, en grand en mode enfants`,chercherIcone:`Chercher une icône`,aucun:`Aucun`,pictoChoisi:`Picto du ticket`,pictoActuel:e=>`Picto actuel : ${e}`,repeter:`Répéter`,bientot:`bientôt`,description:`Description`,ecrire:`Écrire`,apercu:`Aperçu`,apercuVide:`Rien à afficher.`,etiquettes:`Étiquettes`,ajouterEtiquette:`+ Ajouter`,nouvelleEtiquette:`Nouvelle étiquette`,retirerEtiquette:e=>`Retirer l'étiquette ${e}`,historique:(e,t,n,r=!1)=>`${e?`Créé par ${e} le ${t}`:r?`Créé par une automatisation le ${t}`:`Créé le ${t}`} · Modifié le ${n}`,enregistrer:`Enregistrer`,annuler:`Annuler`,supprimer:`Supprimer`,archiver:`Archiver`,valider:`Valider`,ecarter:`Écarter`,envoi:`Envoi…`,modifieAilleurs:`Ce ticket vient d'être modifié sur un autre écran.`,nonEnregistre:`Vos changements n'ont pas été enregistrés.`,recharger:`Recharger`,votreTexte:`Votre texte (à recopier si besoin)`,disparu:`Ce ticket n'est plus sur le tableau.`,connexionPerdue:`Connexion perdue : le ticket n'a pas été enregistré.`,droitsChanges:`Vos droits ont changé : la fiche s'est fermée sans rien enregistrer.`,choixIdee:`Ce que tu proposes`,cestUneIdee:`C'est une idée`,jeMenOccupe:`Je m'en occupe`,ideePartie:`Ton idée est partie ! Un parent va la regarder.`,ticketCree:`C'est noté !`,confirmer:{ecarter:`Écarter cette idée ? Elle sera archivée.`,archiver:`Archiver ce ticket ? Il quitte le tableau et reste dans l'historique.`,supprimer:`Supprimer définitivement ce ticket ? Préférez Archiver pour garder l'historique.`,boutonEcarter:`Écarter`,boutonArchiver:`Archiver`,boutonSupprimer:`Supprimer définitivement`,abandonner:`Abandonner les changements ?`,boutonAbandonner:`Abandonner`},erreurs:{titreVide:`Le titre est obligatoire.`,motifVide:`Le motif est obligatoire en attente.`,heureSansDate:`Une heure demande une date.`,picto:`Un seul émoji, ou une icône mdi:nom.`,projetVide:`Choisissez un projet.`,tropLong:e=>`${e} caractères au plus.`,tropEtiquettes:e=>`${e} étiquettes au plus.`,etiquetteLongue:e=>`${e} caractères au plus par étiquette.`}},icones:{titre:`Chercher une icône`,recherche:`Rechercher (balai, dents, chien…)`,aucune:`Aucune icône trouvée.`,utiliser:e=>`Utiliser ${e}`,picker:`Toutes les icônes de Home Assistant`},parametres:{entree:`Paramètres`,titre:`Paramètres du Kanban`,reserve:`Réservé aux parents`,retour:`← Tableau`,archiver:`Archiver`,reactiver:`Réactiver`,ouvertsAReassigner:`Tickets ouverts à réassigner ou à finir :`,etAutres:e=>`… et ${e} autre${e>1?`s`:``}`,archives:{titre:`Archivés`,membres:`Membres`,groupes:`Groupes`,aide:`Un membre ou un groupe archivé n'apparaît plus dans les choix. Son historique reste.`,reactiverNom:e=>`Réactiver ${e}`,afficher:`Afficher les archivés`,masquer:`Masquer les archivés`},refuses:`Paramètres réservés aux parents.`,chargement:`Chargement des comptes…`,erreurComptes:`Impossible de lire les comptes Home Assistant.`,enregistrer:`Enregistrer`,annuler:`Annuler`,supprimer:`Supprimer`,modifier:`Modifier`,nomVide:`Le nom est obligatoire.`,membres:{titre:`Membres`,ajouter:`+ Ajouter un membre`,nouveau:`Nouveau membre`,prenom:`Prénom`,prenomVide:`Le prénom est obligatoire.`,role:`Rôle`,parent:`Parent`,enfant:`Enfant`,couleur:`Couleur`,couleurLibre:`Autre couleur`,avatar:`Avatar`,initiales:`Initiales`,avatarActuel:`Avatar actuel`,kawaii:`Avatars kawaii`,kawaiiAide:`Le cercle prend la couleur du membre.`,personne:`Personne Home Assistant`,aucune:`Aucune`,personneTexte:`person.nom (facultatif)`,compte:`Compte Home Assistant`,aucunCompte:`Aucun`,sansCompte:`Pas de compte, utilise la tablette`,enfantSansCompte:`Les enfants n'ont pas de compte : ils utilisent l'écran partagé.`,delier:`Délier`,lieA:e=>`Lié au compte ${e}`,soiMeme:`C'est votre membre : rôle, compte et suppression sont bloqués.`,historique:`A un historique : archivez-le plutôt.`,historiqueAide:`Archivez-le plutôt : il disparaît des choix, son historique reste et vous pourrez le réactiver.`,confirmerArchivage:e=>`Archiver ${e} ? Ce membre disparaît des choix et ses capteurs sont retirés. Son historique reste ; vous pourrez le réactiver.`,soiArchiver:`C'est votre membre : vous ne pouvez pas l'archiver.`,confirmerSuppression:e=>`Supprimer ${e} ?`,modifierNom:e=>`Modifier ${e}`,telephones:e=>`Notifications : ${e} téléphone${e>1?`s`:``}`,aucunTelephone:`Notifications : aucun téléphone`,raisons:{ecran:`écran partagé`,desactive:`désactivé`,lie:`déjà lié à un membre`,inexistant:`inexistant`}},groupes:{titre:`Groupes`,creer:`+ Créer un groupe`,nom:`Nom`,membres:`Membres`,regles:{parent:`automatique : rôle Parent`,enfant:`automatique : rôle Enfant`,tous:`automatique`,libre:`choisis`},parDefaut:`Groupe par défaut : seul son nom se change.`,confirmerSuppression:e=>`Supprimer le groupe ${e} ?`,refusAide:`Réassignez ses tickets, ou archivez le groupe.`,confirmerArchivage:e=>`Archiver le groupe ${e} ? Il disparaît des choix ; ses membres ne changent pas. Vous pourrez le réactiver.`,modifierNom:e=>`Modifier le groupe ${e}`},projets:{titre:`Projets`,nouveau:`+ Nouveau projet`,nom:`Nom`,icone:`Icône`,couleur:`Couleur`,ouverts:e=>`${e} ouvert${e>1?`s`:``}`,archive:`archivé`,natureParDefaut:`Tâches par défaut`,natureLibelle:e=>`Nature par défaut des tâches du projet ${e}`,note:`La nature par défaut préremplit chaque nouveau ticket du projet ; un parent peut la changer ticket par ticket. Seuls les coups de main rapportent des étoiles aux enfants.`,archiver:`Archiver`,desarchiver:`Désarchiver`,archiverPlutot:`Archiver ce projet`,entite:e=>`Liste Home Assistant : ${e}`,confirmerSuppression:e=>`Supprimer le projet ${e} ?`,modifierNom:e=>`Modifier le projet ${e}`},options:{titre:`Options`,ecrans:`Écrans partagés`,comptesDeclares:`Comptes déclarés`,aucunCompte:`Aucun compte disponible.`,compteEcran:`écran partagé · droits d'un enfant`,compteLecteur:`non administrateur · lecture seule`,nonConforme:e=>`non conforme : ${e}`,raisons:{inexistant:`inexistant`,desactive:`désactivé`,systeme:`compte système`,admin:`administrateur`,lie:`lié à un membre`},confirmerAjout:e=>`Déclarer ${e} écran partagé ? Il aura les droits d'un enfant et agira au nom de l'enfant choisi.`,confirmerRetrait:e=>`Retirer ${e} des écrans partagés ? Il ne pourra plus que lire le tableau.`,confirmerRetraitAdmin:e=>`Retirer ${e} des écrans partagés ? Il retrouvera les droits d'un parent (administrateur Home Assistant).`,confirmerRetraitLie:(e,t)=>`Retirer ${e} des écrans partagés ? Il retrouvera les droits de ${t}.`,confirmer:`Confirmer`,droits:`Droits`,droitsTexte:`Ceux d'un enfant : proposer une idée, prendre et déplacer ses tickets.`,quiAgit:`Qui agit`,quiAgitTexte:`L'enfant qui touche son avatar (« C'est moi »). C'est son nom qui reste dans l'historique.`,rappel:`Seuls les parents ont un compte Home Assistant. Tout parent gère les membres, groupes, projets et réglages, même s'il n'est pas administrateur de Home Assistant. Un administrateur non lié à un membre est traité comme un parent ; tout autre compte non lié ne peut que lire.`,enfantsCreent:`Les enfants créent des tickets directement`,enfantsCreentAide:`Désactivé par défaut : leurs ajouts arrivent dans Idées.`,faitsVisibles:`Tickets faits visibles pendant`,faitsVisiblesAide:`Puis ils passent dans l'historique.`,faitsTousVisibles:`Les tickets faits restent visibles.`,jours:`jours`,limite:`Limite d'en-cours des enfants`,limiteAide:`Pour les enfants seulement. Un parent peut la dépasser.`,parEnfant:`par enfant`,borne:(e,t)=>`Entre ${e} et ${t}.`,boite:`Boîte à idées`,boiteAide:`Tout le monde propose, un parent valide ou écarte.`,etoiles:`Étoiles en mode enfants`,etoilesAide:`Un coup de main fini rapporte une étoile. Chaque enfant ne voit que les siennes.`,prixEnvie:`Prix d'une envie`,prixEnvieAide:`Les étoiles sont mises de côté à la demande, prises quand un parent dit oui, rendues sinon.`,prixEtoiles:e=>`${e} étoile${e>1?`s`:``}`,moinsCher:`Moins cher`,plusCher:`Plus cher`},tirelires:{titre:`Tirelires`,aide:`Les étoiles se gagnent toutes seules. Un parent corrige un solde, avec un motif : la correction reste dans l'historique.`,disponible:e=>`${e} ★`,disponibleLong:e=>`${e} étoile${e>1?`s`:``} à dépenser`,reserve:e=>`${e} de côté`,semaine:e=>`${e} cette semaine`,corriger:`Corriger`,corrigerNom:e=>`Corriger les étoiles ${Ue(e)}`,historique:`Historique`,historiqueNom:e=>`Historique des étoiles ${Ue(e)}`,masquer:`Masquer`,montant:`Correction`,moins:`Retirer une étoile`,plus:`Ajouter une étoile`,motif:`Motif (facultatif)`,motifExemple:`anniversaire`,apercu:(e,t)=>`${e} → ${t}`,negatif:e=>`Au plus −${e} : le solde ne descend pas sous zéro.`,nul:`Choisissez un nombre d'étoiles à ajouter ou à retirer.`,enregistrer:`Enregistrer`,annuler:`Annuler`,chargement:`Lecture de l'historique…`,aucun:`Aucun mouvement.`,erreurJournal:`Impossible de lire l'historique.`,archives:e=>`Enfants archivés (${e})`,par:e=>`par ${e}`,parAutomatisation:`par une automatisation`,lignes:{gain:e=>`+1 · ${e}`,retrait:(e,t,n)=>`${e===0?`0`:`−${Math.abs(e)}`} · ${t}${n?` · ${n}`:``}`,tirelireVide:` (tirelire vide)`,reservation:(e,t)=>`−${e} réservée${e>1?`s`:``} · ${t}`,debit:(e,t)=>`${e} prise${e>1?`s`:``} · ${t} (envie acceptée)`,remboursement:(e,t)=>`+${e} rendue${e>1?`s`:``} · ${t}`,correction:(e,t)=>`Correction ${e>0?`+`:`−`}${Math.abs(e)}${t?` · ${t}`:``}`},raisons:{sortie_fait:`ressortie de Fait`,nature:`plus un coup de main`,assignes:`réassignée`,autre:`retirée`}},notifications:{titre:`Notifications aux parents`,companion:`sur l'app Companion`,famille:`Pour toute la famille`,parents:`Pour chaque parent`,types:{assignation:{libelle:`Un ticket confié à un parent`,aide:`Ou un ticket de son groupe, s'il n'est encore à personne.`,court:`Confié`},fait_enfant:{libelle:`Un enfant a fini une tâche`,aide:`Les parents sont prévenus, sauf celui qui l'a passée en Fait.`,court:`Fini`},idee:{libelle:`Une idée attend d'être validée`,aide:`Le lien ouvre l'idée : la valider ou l'écarter.`,court:`Idée`},relance:{libelle:`Relance d'un ticket en attente`,aide:`Le jour de sa date de relance, à 8 h.`,court:`Relance`}},telephones:e=>`${e} téléphone${e>1?`s`:``}`,sansLien:`sans lien vers le ticket`,aucunTelephone:`Aucun téléphone trouvé : renseignez sa personne (person.*) dans sa fiche, ou liez son compte, puis installez l'app Companion.`,chargement:`Recherche des téléphones…`,erreurLecture:`Impossible de lire les téléphones des parents.`,coupeFamille:`coupé pour toute la famille`,choixDe:e=>`Notifications de ${e}`,caseDe:(e,t)=>`${e} : ${t}`,tester:`Envoyer un test`,testerDe:e=>`Envoyer un test à ${e}`,envoi:`Envoi…`,testEnvoye:e=>`Test envoyé à ${e} téléphone${e>1?`s`:``}.`,testErreur:e=>`Échec de l'envoi : ${e}.`,aucunParent:`Aucun parent actif.`}},modeles:{bouton:`Modèles`,feuille:{titre:`Ajouter depuis un modèle`,gerer:`Gérer`,consigne:`Un toucher crée tout de suite. « Choisir… » pour changer qui ou quand.`,fermer:`Fermer`,choisir:`Choisir…`,choisirAria:e=>`Choisir qui et quand pour ${e}`,vide:`Aucun modèle pour l'instant.`,creerUn:`Créer un modèle`,envoi:`Création…`},choisir:{pourChacun:`Pour chacun de`,ensemble:`Ensemble`,pourGroupe:e=>`Pour le groupe ${e}`,echeance:`Échéance`,retour:`Retour`,creerPour:e=>`Créer pour ${e}`,creerGroupe:e=>`Créer pour le groupe ${e}`,personne:`Choisissez au moins une personne`,segments:{aujourd_hui:`Aujourd'hui`,demain:`Demain`,aucune:`Aucune`,dans_n_jours:e=>`Dans ${e} j`}},annuler:`Annuler`,depuisModele:`depuis un modèle`,enregistre:e=>`Modèle « ${e} » enregistré.`,echeances:{aucune:`sans échéance`,aujourdhui:`aujourd'hui`,demain:`demain`,dansJours:e=>e>1?`dans ${e} jours`:`dans 1 jour`},archive:e=>`${e} (archivé)`,personne:`personne pour l'instant`,court:{chacun:e=>`Un pour chacun : ${e}`,ensemble:e=>`Tous ensemble : ${e}`,groupe:e=>`Groupe ${e}, le premier qui le prend`},clair:{chacun:e=>`Un ticket pour chacun : ${e}`,ensemble:e=>`Un seul ticket, pour ${e} ensemble`,groupe:e=>`Un ticket pour le groupe ${e}, pris par le premier qui dit « C'est moi »`,coupDeMain:`coup de main (une étoile pour chaque enfant)`,obligatoire:`à faire quand même, sans étoile`,pasDeSecond:`Une personne qui a encore le sien n'en reçoit pas un second.`},avertissements:{projet:e=>`Le projet ${e} est archivé : ce modèle ne peut pas servir.`,groupe:e=>`Le groupe ${e} est archivé : ce modèle ne peut pas servir.`,membre:e=>`${e} est archivé : il sera ignoré.`,aucunMembre:`Aucun membre actif : ce modèle ne peut pas servir.`},inutilisable:{projet:e=>`Projet ${e} archivé`,groupe:e=>`Groupe ${e} archivé`,membres:`Aucun membre actif`},parametres:{ligne:`Modèles de tâches`,ligneNombre:e=>e>1?`${e} modèles`:e===1?`1 modèle`:`aucun modèle`,fil:`Paramètres`,titre:`Modèles de tâches`,intro:`Des tickets préremplis qu'un parent ajoute en un toucher, depuis le bouton « Modèles » ou un bouton de tableau de bord. Ils ne créent rien tout seuls.`,liste:`Liste des modèles`,nouveau:`+ Nouveau modèle`,deplacer:e=>`Déplacer ${e}`,position:(e,t,n)=>`${e} : ${t} sur ${n}`,archives:e=>`Modèles archivés (${e})`,aucun:`Aucun modèle pour l'instant : « + Nouveau modèle » en crée un.`},fiche:{modifier:e=>`Modifier « ${e} »`,nouveau:`Nouveau modèle`,fermer:`Fermer`,picto:`Picto`,titre:`Titre du ticket (et nom du bouton)`,nomDifferent:e=>`Nom actuel du bouton : « ${e} » (il prendra le titre)`,pourQui:`Pour qui`,pour:{chacun:{libelle:`Chacun`,aide:`un ticket par personne`},ensemble:{libelle:`Ensemble`,aide:`un ticket pour tous`},groupe:{libelle:`Un groupe`,aide:`le premier qui le prend`}},membres:`Membres`,groupe:`Groupe`,echeance:`Échéance`,echeances:{aujourd_hui:`Aujourd'hui`,demain:`Demain`,dans_n_jours:`Dans N jours`,aucune:`Aucune`},jours:`Nombre de jours`,heure:`Heure (facultative)`,projet:`Projet`,priorite:`Priorité`,priorites:{normale:`Normale`,haute:`Haute`,basse:`Basse`},nature:`Nature`,natures:{obligatoire:`À faire quand même`,coup_de_main:`Coup de main ★`},description:`Description (markdown)`,etiquettes:`Étiquettes :`,retirerEtiquette:e=>`Retirer l'étiquette ${e}`,enClair:`En clair`,dansHA:`Dans Home Assistant`,boutonHA:(e,t)=>[`Le bouton `,e,` le déclenche : un bouton de tableau de bord, une étiquette NFC ou une automatisation, ou « ${t} » à Assist, si vous lui exposez le bouton.`],boutonApres:`Le bouton apparaîtra dans Home Assistant après l'enregistrement.`,boutonArchive:`Pas de bouton tant que le modèle est archivé.`,enregistrer:`Enregistrer`,envoi:`Envoi…`,archiver:`Archiver`,desarchiver:`Désarchiver`,supprimer:`Supprimer`,confirmerSupprimer:e=>`Supprimer « ${e} » ? Les tickets déjà créés restent.`,boutonSupprimer:`Supprimer`,note:`Modifier le modèle ne change pas les tickets déjà créés. Le supprimer non plus.`,titreObligatoire:`Donnez un titre au ticket.`,membresObligatoires:`Choisissez au moins un membre.`,groupeObligatoire:`Choisissez le groupe.`,conflit:`Ce modèle a changé entre-temps`,recharger:`Recharger`,quitter:`Des modifications ne sont pas enregistrées. Les abandonner ?`,abandonner:`Abandonner`,enregistreOk:`Modèle enregistré.`}},lien:{absent:`Ce ticket n'est plus sur le tableau.`},recurrence:{ticketRecurrent:`Ticket récurrent`,frequences:{une_fois:`Une fois`,jour:`Chaque jour`,semaine:`Chaque semaine`,mois:`Chaque mois`},desactiveIdee:`Une idée se répète une fois validée.`,desactiveFait:`Ce ticket est fait.`,desactiveColonneFait:`Une carte mise dans « Fait » ne se répète pas : choisissez une autre colonne.`,desactiveColonneIdee:`Une idée se répète une fois validée : choisissez une autre colonne.`,elleRevient:`Elle revient`,bases:{dates_fixes:`À dates fixes`,apres_fin:`Après avoir été finie`},basesAide:{dates_fixes:`Les poubelles, le lundi et le jeudi`,apres_fin:`Changer les draps, 2 semaines après`},apparition:`Quand la carte apparaît-elle ?`,apparitions:{le_jour_meme:`Le jour prévu, pas avant`,des_que_faite:`Dès que la précédente est faite`},apparitionsAide:{le_jour_meme:`Personne ne peut la faire en avance.`,des_que_faite:`Elle attend au tableau jusqu'à son jour.`},changementModeAide:e=>`La prochaine carte (${e}) sera créée tout de suite.`,premiereApparaitra:e=>`La première carte apparaîtra le ${e}${e.endsWith(`.`)?``:`.`}`,apparaitCeJourLa:`(apparaît ce jour-là)`,resumeApparition:{le_jour_meme:` ; la carte apparaît le jour même`,des_que_faite:` ; la suivante apparaît dès que la précédente est faite`},intervalle:`Intervalle`,tousLes:e=>e===`semaine`?`Toutes les`:`Tous les`,unite:(e,t)=>e===`jour`?t>1?`jours`:`jour`:e===`semaine`?t>1?`semaines`:`semaine`:`mois`,moins:`Moins`,plus:`Plus`,jours:`Les jours`,joursCourts:[`L`,`M`,`M`,`J`,`V`,`S`,`D`],joursLongs:[`lundi`,`mardi`,`mercredi`,`jeudi`,`vendredi`,`samedi`,`dimanche`],jourDuMois:`Le jour du mois`,le:`le`,duMois:`du mois`,dernierJour:`dernier jour`,commenceLe:`Commence le`,aFaireAvant:`À faire avant`,aFaireAvantAide:`facultatif : l'heure de l'échéance de chaque carte`,qui:`Qui la fait à chaque fois`,modes:{tour_de_role:`À tour de rôle`,ensemble:`Tous ensemble`,premier:`Le premier qui la prend`},membres:`Les personnes`,groupe:`Le groupe`,ordre:`Ordre :`,avancer:e=>`Avancer ${e}`,reculer:e=>`Reculer ${e}`,sarrete:`S'arrête`,fins:{jamais:`Jamais`,le:`À une date`,apres:`Après un nombre de fois`},dateFin:`Date de fin`,nombreFois:`Nombre de fois`,fois:`fois`,resume:`Résumé et prochaines dates`,calcul:`Calcul…`,ligneDatesFixes:`Si elle n'est pas faite à temps, la carte reste en retard et ne se dédouble pas.`,exempleApresFin:e=>`Exemple : finie aujourd'hui, elle revient le ${e}${e.endsWith(`.`)?``:`.`}`,plusAucune:`Plus aucune carte : la fin est atteinte.`,recalculer:`Recalculer aussi la carte ouverte`,recalculerAide:`Sa date suit la nouvelle règle ; qui la fait aussi, si elle n'est pas commencée.`,recalculerProchaine:`Recalculer aussi la prochaine carte`,recalculerProchaineAide:`Elle n'est pas encore créée : sa date suit la nouvelle règle.`,mentionPartages:`Les changements du titre, du picto, du projet, de la nature et de la description valent aussi pour les prochaines cartes.`,colonneFixee:`Une tâche récurrente commence dans « À faire ».`,cetteCarte:`Cette carte`,cetteFois:`Cette fois`,tousLesJours:e=>e>1?`Tous les ${e} jours`:`Tous les jours`,toutesLesSemaines:e=>e>1?`Toutes les ${e} semaines`:`Toutes les semaines`,tousLesMois:e=>e>1?`Tous les ${e} mois`:`Tous les mois`,leJour:e=>`le ${e}`,leJourDuMois:e=>e===-1?`le dernier jour`:e===1?`le 1er`:`le ${e}`,apresFinie:(e,t)=>`${e} ${t===`jour`?e>1?`jours`:`jour`:t===`semaine`?e>1?`semaines`:`semaine`:`mois`} après avoir été finie`,avant:e=>`, avant ${e}`,resumeTour:e=>`, à tour de rôle : ${e}`,resumeEnsemble:e=>`, tous ensemble : ${e}`,resumePremier:e=>`, pour le premier du groupe ${e} qui la prend`,jusquau:e=>`, jusqu'au ${e}`,nFois:e=>`, ${e} fois`,et:`et`,erreurs:{jours:`Choisis au moins un jour.`,membres:`Choisis au moins une personne.`,groupe:`Choisis le groupe qui pourra la prendre.`,finDate:`Choisis la date de fin.`,finNombre:`De 1 à 999 fois.`,intervalle:`De 1 à 99.`,debut:`Choisis la date de début.`},historique:(e,t)=>e?`Créée par ${e} le ${t}`:`Créée le ${t}`,dejaFaite:e=>e===0?`Pas encore faite`:e===1?`Déjà faite 1 fois`:`Déjà faite ${e} fois`,carteNumero:e=>`Carte n° ${e}`,carteNumeroCourt:e=>`carte n° ${e}`,prochaine:(e,t)=>t?`Prochaine : ${e}, ${t}`:`Prochaine : ${e}`,derniereFois:`Dernière fois`,arretee:`Répétition arrêtée`,termineeLe:e=>`Répétition terminée le ${e}`,terminee:`Répétition terminée`,creeeParLaRepetition:`Créée par la répétition`,arreter:`Arrêter la répétition`,reprendre:`Reprendre la répétition`,confirmerArreter:`Arrêter ? La carte ouverte reste ; les suivantes ne seront plus créées.`,boutonArreter:`Arrêter`,confirmerSupprimer:e=>`Supprimer cette carte ? La suivante sera créée : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,confirmerArchiver:e=>`Archiver cette carte ? La suivante sera créée : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,confirmerSupprimerJourMeme:e=>`Supprimer cette carte ? La suivante apparaîtra le jour prévu : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,confirmerArchiverJourMeme:e=>`Archiver cette carte ? La suivante apparaîtra le jour prévu : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,lesDeux:e=>e===2?`les deux`:`les ${e}`,premierQuiLaPrend:`le premier qui la prend`,titreParametres:`Tâches récurrentes`,aucune:`Aucune tâche récurrente. Choisissez « Chaque jour », « Chaque semaine » ou « Chaque mois » dans la fiche d'un ticket.`,etats:{active:`active`,arretee:`arrêtée`,terminee:e=>`terminée le ${e}`},arreterCourt:`Arrêter`,reprendreCourt:`Reprendre`,reprendreRegle:e=>`Reprendre « ${e} »`,repriseAide:`Sa fin est atteinte : choisissez une nouvelle fin pour la reprendre.`,repriseConflitVersion:`Cette répétition a changé entre-temps. Vérifiez la fin, puis réessayez.`,annuler:`Annuler`,supprimer:`Supprimer`,confirmerSupprimerRegle:`Supprimer la règle ? Les cartes déjà créées restent, sans la répétition.`,boutonSupprimerRegle:`Supprimer la règle`,ouvrirCarte:`Ouvrir la carte`,ouvrirCarteDe:e=>`Ouvrir la carte « ${e} »`,ouvrirDerniereCarte:`Ouvrir la dernière carte`,ouvrirDerniereCarteDe:e=>`Ouvrir la dernière carte « ${e} »`},enfants:{titre:`Le tableau des enfants`,mode:`Mode enfants`,maintenir:`Maintenir 2 secondes pour éteindre`,colonnes:{idee:`Mes idées`,a_faire:`À faire`,en_cours:`Je m'y mets`,en_attente:`En pause`,fait:`Bravo, fini !`},deplierPause:e=>`En pause : ${e} tâche${e>1?`s`:``}. Afficher la colonne`,replierPause:`Replier la colonne « En pause »`,retourAuto:`Revenir à l'automatique`,retourAutoAide:`Le mode enfants s'allume tout seul sur la tablette et sur la vue des enfants.`,actions:{commencer:`Je m'y mets`,finir:`Fini !`,reprendre:`Je reprends`,pasMoi:`Pas moi`,pasMoiLong:`Pas moi : rendre la tâche au groupe`,bloquee:`Finis d'abord une tâche`},prendre:{titre:`Qui veut s'en occuper ?`,aide:`Touche ta tête pour prendre la tâche.`,vide:`Tout est pris, bravo !`,cestMoi:`C'est moi :`,sOccupe:e=>`${e} s'en occupe`,confier:e=>`Confier à ${e}`},quiEsTuAide:(e,t=2)=>`C'est ${e}. On revient à « personne » après ${t} minute${t>1?`s`:``} sans toucher.`,jauge:(e,t)=>`${e} tâche${e>1?`s`:``} en cours sur ${t}`,jaugeCourte:(e,t)=>`${e}/${t}`,reperes:{etoile:`Coup de main : rapporte une étoile`,plusUneEtoile:`+1 étoile`,epingle:`à faire quand même`,recurrente:`Tâche qui revient`,demandee:`Demandée : papa ou maman va dire oui`,prixEnvie:e=>`${e} ★`,prixEnvieLong:e=>`Envie : ${e} étoile${e>1?`s`:``}`,avec:e=>`avec ${e}`,enRetard:`en retard`,ceSoir:`ce soir`},limiteDouce:`Termine d'abord une tâche`,felicitation:{etoile:`Bravo ! +1 étoile`,sansEtoile:`Bravo, c'est fait !`},etoiles:{pastille:e=>`${e} étoile${e>1?`s`:``} : voir mes étoiles`,tirelire:e=>`La tirelire ${Ue(e)}`,tirelireRegion:`Tirelire d'étoiles`,etoiles:`étoiles`,semaine:e=>`cette semaine : ${e}`,misesDeCote:e=>`${e} mise${e>1?`s`:``} de côté`,proposer:`Proposer une envie`,proposerLabel:(e,t)=>`Proposer une envie : ${e} étoile${e>1?`s`:``}${t?`, il en manque ${t}`:``}`,gratuit:`Une idée, c'est gratuit`,enPause:`Les étoiles sont en pause.`},idee:{titre:`J'ai une idée`,titreEnvie:`Une autre envie`,fermer:`Fermer`,retour:`Retour`,etape:(e,t)=>`Étape ${e} sur 3 : ${t}`,etapes:[`pour quoi`,`la raconter`,`c'est parti`],pourQuoi:`C'est une idée pour…`,pourQuoiEnvie:`C'est une envie de…`,raconter:`Tu veux la raconter ?`,ecrire:`Ou écris-la (un grand peut aider)`,pasOblige:`Pas obligé : le picto suffit, un parent complète.`,envoyer:`J'envoie`,envoi:`Envoi…`,partie:`Ton idée est partie !`,partieEnvie:`Ton envie est partie !`,regarder:`Papa ou maman va la regarder.`,uneAutre:`Une autre idée`,retourTableau:`Retour au tableau`,prix:e=>`Elle coûte ${e} étoile${e>1?`s`:``}`,manque:e=>`Il manque ${e} étoile${e>1?`s`:``}`,fermee:`La boîte à idées est fermée.`},mesEtoiles:{titre:`Mes étoiles`,titreDe:e=>`Les étoiles ${Ue(e)}`,retour:`Retour`,choisir:`Les étoiles de quel enfant ?`,grille:(e,t)=>`${e} étoile${e>1?`s`:``} à dépenser${t?`, ${t} mise${t>1?`s`:``} de côté`:``}`,semaine:e=>`Cette semaine : +${e}`,reserve:e=>`${e} étoile${e>1?`s`:``} mise${e>1?`s`:``} de côté pour ta demande`,commentGagner:`Comment j'en gagne`,regleCoup:`Un coup de main fini = 1 étoile`,regleOblig:`Devoirs, instrument : à faire quand même, sans étoile`,proposer:`Proposer une envie`,jeLaVeux:`Je la veux !`,encore:e=>`Encore ${e} étoile${e>1?`s`:``}`,prix:e=>`${e} étoile${e>1?`s`:``}`,autre:`Une autre envie`,parentSansBouton:`Seul un enfant propose une envie, depuis son écran ou la tablette.`,insuffisantes:e=>`Il manque ${e} étoile${e>1?`s`:``}.`},aValider:{bouton:`À valider`,boutonNombre:e=>`À valider (${e})`,titre:`Idées à valider`,retour:`Retour`,vide:`Rien à valider.`,ideeDe:e=>/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Idée d'${e}`:`Idée de ${e}`,envieDe:(e,t)=>`${/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Envie d'${e}`:`Envie de ${e}`} · ${t} étoile${t>1?`s`:``}`,parAutomatisation:`Idée d'une automatisation`,ideeProposee:`Idée proposée`,valider:`Valider`,ecarter:`Écarter`,ouvrir:`Ouvrir`,nature:`Nature à la validation`,natureEtoile:`Coup de main ★`,natureEpingle:`À faire quand même`,oui:`Oui`,pasMaintenant:`Pas maintenant`,ouiAide:(e,t)=>`${e} étoile${e>1?`s`:``} ser${e>1?`ont`:`a`} prise${e>1?`s`:``} dans la tirelire ${Ue(t)}`,nonAide:(e,t)=>`Les ${e} étoile${e>1?`s`:``} revien${e>1?`nent`:`t`} à ${t}`,confirmerEcart:(e,t,n)=>n?`Écarter cette envie ? ${e>1?`Les ${e} étoiles reviendront`:`L'étoile reviendra`} à ${t}.`:`Écarter cette envie ?`,ouiEcarter:`Oui, écarter`}},carteMurale:{titre:`Kanban`,ouvrirKanban:`Ouvrir le Kanban`,modifierDansKanban:`Modifier dans le Kanban`,apercuLectureSeule:`Aperçu : lecture seule`,referencesIntrouvables:`Un projet, une personne ou un groupe de cette carte n'existe plus : vérifiez sa configuration.`},editeurCarte:{titre:`Carte Kanban familial`,rubriques:{affichage:`Affichage`,vue:`Vue de départ`,filtres:`Filtres`,colonnes:`Colonnes`,modeEnfants:`Mode enfants`,tablette:`Tablette`},titreCarte:`Titre`,titreAide:`Laisser vide pour une carte sans titre.`,taille:`Taille`,tailles:{confortable:`Confortable`,compacte:`Compacte`},vues:{depart:`Comme le panneau`,globale:`Globale`,projet:`Par projet`,personne:`Par personne ou groupe`},departAide:`« Mes tâches », ou le groupe Enfants sur l'écran partagé.`,vueEnregistree:`Partir d'une vue enregistrée`,choisirVue:`Choisir une vue…`,aucuneVue:`Aucune vue enregistrée sur ce compte.`,copiee:e=>`Copiée de la vue « ${e} ». Changer cette vue ensuite ne change pas la carte.`,projets:`Projets`,projetsAide:`Aucun projet coché : tous les projets.`,personnes:`Personnes`,personnesAide:`Pour la vue par personne ; le groupe, s'il est choisi, prime.`,groupe:`Groupe`,aucunGroupe:`Aucun`,regroupement:`Regroupement`,regroupements:{aucun:`Aucun`,projet:`Par projet`,personne:`Par personne`},auMoinsUne:`Au moins une colonne.`,modes:{auto:`Automatique`,oui:`Oui`,non:`Non`},modeAide:`Automatique : allumé sur l'écran partagé et pour la vue des enfants.`,disposition:`Disposition`,dispositions:{un_enfant:`Un enfant à la fois`,couloirs:`Tous les enfants`},dispositionAide:`Quand un enfant agit. Un parent voit toujours tous les enfants.`,retour:`Retour automatique (minutes)`,retourAide:`Sans qu'on touche la carte pendant ce délai, elle revient à sa vue de départ et, sur l'écran partagé, à « Qui es-tu ? ».`,retourInvalide:`Un nombre entier de minutes, de 1 à 30.`,introuvable:`(introuvable)`,cleInconnue:e=>`Clé inconnue ignorée : ${e}`,chargement:`Lecture des projets et des personnes…`,injoignable:`Le Kanban n'est pas joignable : les listes de projets et de personnes ne peuvent pas être lues. Le reste se règle ici, ou en YAML.`},unEnfant:{mesTaches:`Mes tâches`,vide:`Rien à faire pour l'instant. Regarde ce qui est à prendre !`,fini:`Fini :`,ideesAttendent:e=>e>1?`${e} idées attendent le oui`:`${e} idée attend le oui`,cestMoi:`C'est moi !`,aide:`Sans toucher l'écran un moment, la tablette revient à « Qui es-tu ? ».`,etats:{en_cours:`Je m'y mets`,a_faire:`À faire`,en_attente:`En pause`}}},We={setTimeout:(e,t)=>setTimeout(e,t),clearTimeout:e=>clearTimeout(e)};function Ge(e,t){if(e&&typeof e==`object`&&t in e)return e[t]}function Ke(e){return e&&typeof e==`object`&&`error`in e?e.error:void 0}function T(e){if(typeof e==`number`)return e;for(let t of[e,Ke(e)]){let e=Ge(t,`code`);if(typeof e==`string`||typeof e==`number`)return e}}function qe(e){for(let t of[e,Ke(e)]){let e=Ge(t,`champs`);if(Array.isArray(e))return e.filter(e=>typeof e==`string`)}return[]}function Je(e){if(T(e)!==`etoiles_insuffisantes`)return null;for(let t of[e,Ke(e)]){let e=Ge(t,`manque`);if(typeof e==`number`&&Number.isInteger(e)&&e>0)return e}return null}function Ye(e){for(let t of[e,Ke(e)]){let e=Ge(t,`message`);if(typeof e==`string`&&e.trim())return e}}function Xe(e,t=!0){let n=T(e),r=Ye(e),i=w.erreurs;switch(n){case`unauthorized`:case`invalid_format`:return{titre:i.refusee,texte:r??i.inattendue};case`limite_en_cours`:return{titre:i.limite,texte:r??i.inattendue};case`version_conflict`:return{titre:i.conflitVersion,texte:i.conflitVersionTexte};case`conflict`:return{titre:i.impossible,texte:r??i.inattendue};case`not_found`:return{titre:i.introuvable,texte:r??i.inattendue};case`not_loaded`:return{titre:i.indisponible,texte:w.etat.nonCharge};case 3:return{titre:i.connexionPerdue,texte:t?i.deplacementPerdu:i.actionPerdue};default:return{titre:i.erreur,texte:r??i.inattendue}}}function E(e,t){customElements.get(e)||customElements.define(e,t)}var Ze=3e5,Qe=864e5,$e=e=>String(e).padStart(2,`0`);function et(e){return`${e.getFullYear()}-${$e(e.getMonth()+1)}-${$e(e.getDate())}`}function tt(e){return`${$e(e.getHours())}:${$e(e.getMinutes())}`}function D(e){let[t,n,r]=e.split(`-`).map(Number);return new Date(t,(n??1)-1,r??1)}function nt(e,t){return Math.round((D(t).getTime()-D(e).getTime())/Qe)}function rt(e,t){if(e.statut===`fait`||!e.echeance)return!1;let n=et(t);return e.echeance.date<n?!0:e.echeance.date>n?!1:e.echeance.heure!==null&&e.echeance.heure<tt(t)}var it=new Intl.DateTimeFormat(`fr-FR`,{weekday:`long`}),at=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`short`}),ot=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`long`,year:`numeric`});function st(e){return at.format(D(e.slice(0,10)))}function ct(e){return at.format(new Date(e))}function lt(e){return ot.format(new Date(e))}function ut(e,t){let n=nt(et(t),e);return n===0?`aujourd'hui`:n===1?`demain`:n===-1?`hier`:n>1&&n<=6?it.format(D(e)):st(e)}function dt(e,t){let n=ut(e.date,t);return e.heure?`${n} à ${e.heure}`:n}function ft(e,t){return e.statut!==`en_attente`||!e.attente?.relance_le?!1:!!e.attente.relance_faite||e.attente.relance_le<=et(t)}function pt(e,t,n,r){if(!n||e.statut!==`fait`||!e.fait_le)return!1;let i=new Date(e.fait_le).getTime();return!Number.isNaN(i)&&t.getTime()-i>r*Qe}var O=()=>w.modeles;function mt(e,t){return e.ordre===t.ordre?e.cree_le===t.cree_le?e.id<t.id?-1:+(e.id>t.id):e.cree_le<t.cree_le?-1:1:e.ordre-t.ordre}function ht(e){return[...e.modeles?.values()??[]].filter(e=>!e.archive).sort(mt)}function gt(e){return[...e.modeles?.values()??[]].filter(e=>e.archive).sort(mt)}function _t(e,t,n){let r=[...e];if(t<0||t>=r.length)return r;let[i]=r.splice(t,1);return r.splice(Math.max(0,Math.min(n,r.length)),0,i),r}function vt(e){switch(e.type){case`aujourd_hui`:return O().echeances.aujourdhui;case`demain`:return O().echeances.demain;case`dans_n_jours`:return O().echeances.dansJours(e.jours??1);default:return O().echeances.aucune}}function yt(e,t){let n=vt(e.echeance);return e.echeance.type===`aucune`||!e.contenu.heure?n:t?`${n} à ${e.contenu.heure}`:`${n} ${e.contenu.heure}`}function bt(e,t){let n=t.membres.get(e);return n?n.archive?O().archive(n.prenom):n.prenom:e}function xt(e,t){return e.membres.length?e.membres.map(e=>bt(e,t)).join(`, `):O().personne}function St(e,t){return e.contenu.nature??t.projets.get(e.contenu.projet)?.nature_par_defaut??`coup_de_main`}function Ct(e,t){return t.groupes.get(e.contenu.groupe??``)?.nom??e.contenu.groupe??``}function wt(e,t){let n=[e.pour===`groupe`?O().court.groupe(Ct(e,t)):e.pour===`ensemble`?O().court.ensemble(xt(e,t)):O().court.chacun(xt(e,t)),yt(e,!1)],r=t.projets.get(e.contenu.projet);return r&&n.push(r.nom),St(e,t)===`coup_de_main`&&n.push(`★`),n.join(` · `)}function Tt(e,t){let n=O().clair,r=[e.pour===`groupe`?n.groupe(Ct(e,t)):e.pour===`ensemble`?n.ensemble(xt(e,t)):n.chacun(xt(e,t)),yt(e,!0)],i=t.projets.get(e.contenu.projet);i&&r.push(i.nom),r.push(St(e,t)===`coup_de_main`?n.coupDeMain:n.obligatoire);let a=`${r.join(` · `)}.`;return e.pour===`chacun`?`${a} ${n.pasDeSecond}`:a}function Et(e,t){let n=[],r=t.projets.get(e.contenu.projet);if(r?.archive&&n.push(O().avertissements.projet(r.nom)),e.pour===`groupe`){let r=t.groupes.get(e.contenu.groupe??``);return r?.archive&&n.push(O().avertissements.groupe(r.nom)),n}let i=e.membres.map(e=>t.membres.get(e)).filter(e=>!!e?.archive);for(let e of i)n.push(O().avertissements.membre(e.prenom));return e.membres.length&&!e.membres.some(e=>t.membres.get(e)?.archive===!1)&&n.push(O().avertissements.aucunMembre),n}function Dt(e,t){let n=t.projets.get(e.contenu.projet);if(n?.archive)return O().inutilisable.projet(n.nom);if(e.pour===`groupe`){let n=t.groupes.get(e.contenu.groupe??``);return n?.archive?O().inutilisable.groupe(n.nom):null}return e.membres.some(e=>t.membres.get(e)?.archive===!1)?null:O().inutilisable.membres}function Ot(e,t){return[...t.membres.values()].filter(t=>!t.archive&&(t.role===`enfant`||e.membres.includes(t.id))).map(t=>({membre:t,coche:e.membres.includes(t.id)}))}function kt(e){let t=[{type:`aujourd_hui`,jours:null},{type:`demain`,jours:null},{type:`aucune`,jours:null}];return e.echeance.type===`dans_n_jours`&&t.push({type:`dans_n_jours`,jours:e.echeance.jours}),t}function At(e,t){return e.type===t.type&&(e.type!==`dans_n_jours`||e.jours===t.jours)}function jt(e,t,n){let r={};return e.pour!==`groupe`&&!zt(e.membres,t)&&(r.membres=[...t]),At(e.echeance,n)||(r.echeance={...n}),r}function Mt(e,t,n){if(e.pour===`groupe`)return O().choisir.creerGroupe(Ct(e,n));if(!t.length)return O().choisir.personne;let r=t.map(e=>n.membres.get(e)?.prenom??e),i=r.length<2?r.join(``):`${r.slice(0,-1).join(`, `)} et ${r[r.length-1]}`;return O().choisir.creerPour(i)}function Nt(e,t){return{titre:``,projet:t,description:``,priorite:`normale`,etiquettes:[],groupe:null,heure:null,picto:null,nature:e.projets.get(t)?.nature_par_defaut??`coup_de_main`}}function Pt(e){return[...e.projets.values()].find(e=>!e.archive)?.id??``}function Ft(e){return{nom:``,contenu:Nt(e,Pt(e)),pour:`chacun`,membres:[],echeance:{type:`aujourd_hui`,jours:null}}}function It(e,t){return{nom:e.nom,contenu:{...e.contenu,etiquettes:[...e.contenu.etiquettes],nature:St(e,t)},pour:e.pour,membres:[...e.membres],echeance:{...e.echeance}}}function Lt(e,t,n){let r=e.groupe&&!e.assignes.length?e.groupe:null,i={type:`aucune`,jours:null};if(e.echeance){let n=nt(t,e.echeance.date);n===0?i={type:`aujourd_hui`,jours:null}:n===1?i={type:`demain`,jours:null}:n>1&&(i={type:`dans_n_jours`,jours:Math.min(n,365)})}return{nom:e.titre,contenu:{titre:e.titre,projet:e.projet,description:e.description,priorite:e.priorite,etiquettes:[...e.etiquettes],groupe:r,heure:i.type===`aucune`?null:e.echeance?.heure??null,picto:e.picto,nature:e.nature??n.projets.get(e.projet)?.nature_par_defaut??`coup_de_main`},pour:r?`groupe`:`chacun`,membres:r?[]:[...e.assignes],echeance:i}}function Rt(e,t){let n=e.contenu.titre.trim(),r=e.pour===`groupe`?e.contenu.groupe:null;return{nom:n.slice(0,60),contenu:{...e.contenu,titre:n,groupe:r,heure:e.echeance.type===`aucune`?null:e.contenu.heure||null,etiquettes:[...e.contenu.etiquettes],nature:St(e,t)},pour:e.pour,membres:e.pour===`groupe`?[]:[...e.membres],echeance:{type:e.echeance.type,jours:e.echeance.type===`dans_n_jours`?e.echeance.jours:null}}}function zt(e,t){return JSON.stringify(e)===JSON.stringify(t)}function Bt(e,t){let n={};return e.nom!==t.nom&&(n.nom=t.nom),zt({...e.contenu},t.contenu)||(n.contenu=t.contenu),e.pour!==t.pour&&(n.pour=t.pour),zt(e.membres,t.membres)||(n.membres=t.membres),zt({type:e.echeance.type,jours:e.echeance.jours??null},t.echeance)||(n.echeance=t.echeance),n}function Vt(e,t){return{type:e,jours:e===`dans_n_jours`?t.jours??1:t.jours}}function Ht(e,t){if(!t)return null;for(let[n,r]of Object.entries(t))if(n.startsWith(`button.`)&&r?.attributes?.modele_id===e)return n;return null}var k=class extends He{createRenderRoot(){return this}},A={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Ut=e=>(...t)=>({_$litDirective$:e,values:t}),Wt=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},Gt=`important`,Kt=` !`+Gt,j=Ut(class extends Wt{constructor(e){if(super(e),e.type!==A.ATTRIBUTE||e.name!==`style`||e.strings?.length>2)throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.")}render(e){return Object.keys(e).reduce((t,n)=>{let r=e[n];return r==null?t:t+`${n=n.includes(`-`)?n:n.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g,`-$&`).toLowerCase()}:${r};`},``)}update(e,[t]){let{style:n}=e.element;if(this.ft===void 0)return this.ft=new Set(Object.keys(t)),this.render(t);for(let e of this.ft)t[e]??(this.ft.delete(e),e.includes(`-`)?n.removeProperty(e):n[e]=null);for(let e in t){let r=t[e];if(r!=null){this.ft.add(e);let t=typeof r==`string`&&r.endsWith(Kt);e.includes(`-`)||t?n.setProperty(e,t?r.slice(0,-11):r,t?Gt:``):n[e]=r}}return b}}),qt=[{id:`renard`,libelle:`Renard`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<path d="M22 60 L27 14 L56 40 Z" fill="#f28c3f" stroke="#cf6a22" stroke-width="2" stroke-linejoin="round"/>
<path d="M98 60 L93 14 L64 40 Z" fill="#f28c3f" stroke="#cf6a22" stroke-width="2" stroke-linejoin="round"/>
<path d="M30 48 L31 26 L47 40 Z" fill="#fff3e6"/><path d="M90 48 L89 26 L73 40 Z" fill="#fff3e6"/>
<ellipse cx="60" cy="72" rx="41" ry="35" fill="#f28c3f" stroke="#cf6a22" stroke-width="2"/>
<path d="M21 76 Q40 68 60 84 Q80 68 99 76 Q90 104 60 106 Q30 104 21 76 Z" fill="#fff6ec"/>
<ellipse cx="45" cy="66" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="64" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="66" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="64" r="1.8" fill="#ffffff"/>
<ellipse cx="33" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<ellipse cx="60" cy="86" rx="4.6" ry="3.3" fill="#3a2a22"/>
<path d="M56 91q4 3.5 8 0" stroke="#3a2a22" stroke-width="2" fill="none" stroke-linecap="round"/>
</svg>
`},{id:`ours`,libelle:`Ours`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<circle cx="29" cy="42" r="15" fill="#c48a5c" stroke="#9c6a43" stroke-width="2"/><circle cx="91" cy="42" r="15" fill="#c48a5c" stroke="#9c6a43" stroke-width="2"/>
<circle cx="29" cy="42" r="7.5" fill="#efc29e"/><circle cx="91" cy="42" r="7.5" fill="#efc29e"/>
<ellipse cx="60" cy="72" rx="41" ry="36" fill="#c48a5c" stroke="#9c6a43" stroke-width="2"/>
<ellipse cx="60" cy="85" rx="17" ry="12.5" fill="#f3d6b8"/>
<ellipse cx="45" cy="67" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="65" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="67" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="65" r="1.8" fill="#ffffff"/>
<ellipse cx="33" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<ellipse cx="60" cy="80" rx="5.5" ry="3.8" fill="#3a2a22"/>
<path d="M60 84v3M54.5 87.5q2.75 3 5.5 0q2.75 3 5.5 0" stroke="#3a2a22" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`},{id:`chat`,libelle:`Chat`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<path d="M24 56 L29 16 L55 40 Z" fill="#ffc98b" stroke="#e0995a" stroke-width="2" stroke-linejoin="round"/>
<path d="M96 56 L91 16 L65 40 Z" fill="#ffc98b" stroke="#e0995a" stroke-width="2" stroke-linejoin="round"/>
<path d="M32 46 L33 27 L46 39 Z" fill="#ffa3b5"/><path d="M88 46 L87 27 L74 39 Z" fill="#ffa3b5"/>
<ellipse cx="60" cy="72" rx="41" ry="35" fill="#ffc98b" stroke="#e0995a" stroke-width="2"/>
<path d="M60 40v9M51 42l2 6M69 42l-2 6" stroke="#e0995a" stroke-width="3" stroke-linecap="round"/>
<path d="M14 74h13M16 83l12-3M106 74H93M104 83l-12-3" stroke="#c98a55" stroke-width="1.8" stroke-linecap="round"/>
<ellipse cx="45" cy="68" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="66" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="68" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="66" r="1.8" fill="#ffffff"/>
<ellipse cx="33" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<path d="M56.5 75h7l-3.5 3.5z" fill="#ff7a93" stroke="#ff7a93" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M54 80q3 3.5 6 0q3 3.5 6 0" stroke="#2b2233" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`},{id:`lapin`,libelle:`Lapin`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<ellipse cx="44" cy="32" rx="11" ry="27" transform="rotate(-10 44 32)" fill="#ffffff" stroke="#d9cfe0" stroke-width="2"/>
<ellipse cx="76" cy="32" rx="11" ry="27" transform="rotate(10 76 32)" fill="#ffffff" stroke="#d9cfe0" stroke-width="2"/>
<ellipse cx="44" cy="34" rx="5" ry="18" transform="rotate(-10 44 34)" fill="#ffc2d1"/>
<ellipse cx="76" cy="34" rx="5" ry="18" transform="rotate(10 76 34)" fill="#ffc2d1"/>
<ellipse cx="60" cy="80" rx="39" ry="32" fill="#ffffff" stroke="#d9cfe0" stroke-width="2"/>
<ellipse cx="45" cy="76" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="74" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="76" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="74" r="1.8" fill="#ffffff"/>
<ellipse cx="33" cy="87" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="87" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<ellipse cx="60" cy="84" rx="3.6" ry="2.6" fill="#ff7a93"/>
<path d="M60 86.5v2.5M55 89q2.5 3 5 0q2.5 3 5 0" stroke="#2b2233" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`},{id:`panda`,libelle:`Panda`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<circle cx="28" cy="40" r="15" fill="#3b3340"/><circle cx="92" cy="40" r="15" fill="#3b3340"/>
<ellipse cx="60" cy="72" rx="41" ry="36" fill="#ffffff" stroke="#d6d1dc" stroke-width="2"/>
<ellipse cx="44" cy="69" rx="10" ry="13" transform="rotate(25 44 69)" fill="#3b3340"/>
<ellipse cx="76" cy="69" rx="10" ry="13" transform="rotate(-25 76 69)" fill="#3b3340"/>
<circle cx="45" cy="68" r="5" fill="#ffffff"/><circle cx="45.5" cy="68.5" r="3.2" fill="#120d16"/><circle cx="46.6" cy="67" r="1.2" fill="#ffffff"/>
<circle cx="75" cy="68" r="5" fill="#ffffff"/><circle cx="75.5" cy="68.5" r="3.2" fill="#120d16"/><circle cx="76.6" cy="67" r="1.2" fill="#ffffff"/>
<ellipse cx="33" cy="86" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="86" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<ellipse cx="60" cy="81" rx="5" ry="3.4" fill="#3b3340"/>
<path d="M56 86q4 3.5 8 0" stroke="#3b3340" stroke-width="2" fill="none" stroke-linecap="round"/>
</svg>
`},{id:`grenouille`,libelle:`Grenouille`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<circle cx="40" cy="44" r="17" fill="#86d07f" stroke="#5aa653" stroke-width="2"/><circle cx="80" cy="44" r="17" fill="#86d07f" stroke="#5aa653" stroke-width="2"/>
<ellipse cx="60" cy="76" rx="44" ry="32" fill="#86d07f" stroke="#5aa653" stroke-width="2"/>
<circle cx="40" cy="44" r="10" fill="#ffffff"/><circle cx="41" cy="45" r="6" fill="#1d2a1c"/><circle cx="42.8" cy="43" r="2" fill="#ffffff"/>
<circle cx="80" cy="44" r="10" fill="#ffffff"/><circle cx="81" cy="45" r="6" fill="#1d2a1c"/><circle cx="82.8" cy="43" r="2" fill="#ffffff"/>
<ellipse cx="33" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<path d="M42 80 Q60 96 78 80" stroke="#2f5a2b" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</svg>
`},{id:`poussin`,libelle:`Poussin`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<path d="M56 30q2-14 8-2M60 30q8-12 12 1" stroke="#e6a800" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="60" cy="70" r="42" fill="#ffd84d" stroke="#e6b800" stroke-width="2"/>
<ellipse cx="45" cy="66" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="64" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="66" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="64" r="1.8" fill="#ffffff"/>
<ellipse cx="33" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<path d="M53 76 L67 76 L60 85 Z" fill="#ff9f43" stroke="#ff9f43" stroke-width="2" stroke-linejoin="round"/>
</svg>
`},{id:`koala`,libelle:`Koala`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<circle cx="24" cy="50" r="21" fill="#a9b4c2" stroke="#808b9a" stroke-width="2"/><circle cx="96" cy="50" r="21" fill="#a9b4c2" stroke="#808b9a" stroke-width="2"/>
<circle cx="24" cy="50" r="12" fill="#ead9e3"/><circle cx="96" cy="50" r="12" fill="#ead9e3"/>
<ellipse cx="60" cy="72" rx="38" ry="35" fill="#a9b4c2" stroke="#808b9a" stroke-width="2"/>
<ellipse cx="45" cy="64" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="62" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="64" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="62" r="1.8" fill="#ffffff"/>
<ellipse cx="33" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<ellipse cx="60" cy="79" rx="9" ry="11.5" fill="#4a4452"/><ellipse cx="57" cy="75" rx="2.5" ry="3" fill="#ffffff" opacity="0.5"/>
<path d="M56 94q4 3 8 0" stroke="#4a4452" stroke-width="2" fill="none" stroke-linecap="round"/>
</svg>
`},{id:`chien`,libelle:`Chien`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<ellipse cx="60" cy="70" rx="39" ry="35" fill="#f4dcb8" stroke="#c9a273" stroke-width="2"/>
<ellipse cx="24" cy="62" rx="12" ry="25" transform="rotate(18 24 62)" fill="#a8744a" stroke="#86593a" stroke-width="2"/>
<ellipse cx="96" cy="62" rx="12" ry="25" transform="rotate(-18 96 62)" fill="#a8744a" stroke="#86593a" stroke-width="2"/>
<ellipse cx="76" cy="64" rx="11" ry="10" fill="#e3bf8e"/>
<ellipse cx="45" cy="66" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="64" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="66" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="64" r="1.8" fill="#ffffff"/>
<ellipse cx="33" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<ellipse cx="60" cy="86" rx="15" ry="11" fill="#fff4e4"/>
<path d="M57.5 89.5q2.5 7 5 0z" fill="#ff7a93"/>
<ellipse cx="60" cy="80" rx="5.5" ry="4" fill="#3a2a22"/>
<path d="M60 84v3M54.5 87.5q2.75 3 5.5 0q2.75 3 5.5 0" stroke="#3a2a22" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`},{id:`souris`,libelle:`Souris`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<circle cx="28" cy="38" r="20" fill="#c9ccd6" stroke="#8f94a3" stroke-width="2"/><circle cx="92" cy="38" r="20" fill="#c9ccd6" stroke="#8f94a3" stroke-width="2"/>
<circle cx="28" cy="38" r="11" fill="#ffc2d1"/><circle cx="92" cy="38" r="11" fill="#ffc2d1"/>
<ellipse cx="60" cy="74" rx="38" ry="33" fill="#c9ccd6" stroke="#8f94a3" stroke-width="2"/>
<path d="M14 80h16M16 89l14-4M106 80H90M104 89l-14-4" stroke="#8f94a3" stroke-width="1.8" stroke-linecap="round"/>
<ellipse cx="45" cy="70" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="68" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="70" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="68" r="1.8" fill="#ffffff"/>
<ellipse cx="35" cy="84" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="85" cy="84" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<circle cx="60" cy="81" r="4" fill="#ff7a93"/>
<path d="M60 85v2M55 87q2.5 3 5 0q2.5 3 5 0" stroke="#2b2233" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`},{id:`pingouin`,libelle:`Pingouin`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<path d="M55 31q5-10 10 0" stroke="#232c40" stroke-width="3" fill="none" stroke-linecap="round"/>
<ellipse cx="60" cy="70" rx="42" ry="39" fill="#34405a" stroke="#232c40" stroke-width="2"/>
<path d="M60 54c-6-12-31-10-31 12c0 18 14 32 31 32s31-14 31-32c0-22-25-24-31-12z" fill="#ffffff"/>
<ellipse cx="45" cy="68" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="66" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="68" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="66" r="1.8" fill="#ffffff"/>
<ellipse cx="37" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="83" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<path d="M51 77q9-6 18 0q-9 9-18 0z" fill="#ffa53b" stroke="#e08a1e" stroke-width="1.6" stroke-linejoin="round"/>
</svg>
`},{id:`hibou`,libelle:`Hibou`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<path d="M28 46 L22 16 L48 34 Z" fill="#b07a4f" stroke="#8a5c38" stroke-width="2" stroke-linejoin="round"/>
<path d="M92 46 L98 16 L72 34 Z" fill="#b07a4f" stroke="#8a5c38" stroke-width="2" stroke-linejoin="round"/>
<ellipse cx="60" cy="70" rx="40" ry="37" fill="#b07a4f" stroke="#8a5c38" stroke-width="2"/>
<ellipse cx="60" cy="92" rx="20" ry="13" fill="#f1d7b2"/>
<path d="M51 90q3 3 6 0M63 90q3 3 6 0M57 97q3 3 6 0" stroke="#c9a273" stroke-width="1.8" fill="none" stroke-linecap="round"/>
<circle cx="43" cy="64" r="14" fill="#fff4e0" stroke="#e0b98a" stroke-width="2"/><circle cx="77" cy="64" r="14" fill="#fff4e0" stroke="#e0b98a" stroke-width="2"/>
<ellipse cx="44" cy="65" rx="5.5" ry="6.5" fill="#2b2233"/><circle cx="46" cy="63" r="2" fill="#ffffff"/>
<ellipse cx="76" cy="65" rx="5.5" ry="6.5" fill="#2b2233"/><circle cx="78" cy="63" r="2" fill="#ffffff"/>
<ellipse cx="28" cy="82" rx="6" ry="4" fill="#ff8fab" opacity="0.6"/><ellipse cx="92" cy="82" rx="6" ry="4" fill="#ff8fab" opacity="0.6"/>
<path d="M55 75 L65 75 L60 83 Z" fill="#ff9f43" stroke="#e8862a" stroke-width="2" stroke-linejoin="round"/>
</svg>
`}],Jt=new Map(qt.map(e=>[e.id,e])),Yt=/* @__PURE__ */ new Map;function Xt(e){return e?Jt.get(e):void 0}function Zt(e){let t=Xt(e);if(!t)return null;let n=Yt.get(t.id);return n||(n=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(t.svg.trim())}`,Yt.set(t.id,n)),n}var M={idee:`#7650c4`,a_faire:`#56636f`,en_cours:`#b56f00`,en_attente:`#c0375b`,fait:`#21804a`},Qt=/^#[0-9a-fA-F]{6}$/;function N(e){return e&&Qt.test(e)?e:`#8d99a6`}var $t=o`
  :host {
    --kf-fond: var(--primary-background-color, #f3f5f8);
    --kf-surface: var(--card-background-color, #ffffff);
    --kf-surface-2: var(--secondary-background-color, #e7ebf0);
    --kf-texte: var(--primary-text-color, #17212c);
    --kf-texte-2: var(--secondary-text-color, #566373);
    --kf-bordure: var(--divider-color, #dde3ea);
    --kf-primaire: var(--primary-color, #1f62c4);
    --kf-sur-primaire: var(--text-primary-color, #ffffff);
    --kf-erreur: var(--error-color, #b0304f);
    --kf-alerte: var(--warning-color, #b56f00);
    --kf-succes: var(--success-color, #21804a);
    --kf-rayon: var(--ha-card-border-radius, 12px);
    display: block;
    min-height: 100%;
    background: var(--kf-fond);
    color: var(--kf-texte);
    font-family: inherit;
    font-size: 14px;
    -webkit-tap-highlight-color: transparent;
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  button,
  input,
  select {
    font: inherit;
    color: inherit;
  }
  button {
    cursor: pointer;
  }
  button:disabled {
    cursor: default;
    opacity: 0.5;
  }
  :focus-visible {
    outline: 2px solid var(--kf-primaire);
    outline-offset: 2px;
  }
  kf-carte,
  kf-colonne,
  kf-tableau,
  kf-barre-filtres,
  kf-vue-projet,
  kf-vue-personne,
  kf-mobile,
  kf-a-prendre,
  kf-a-valider,
  kf-qui-es-tu,
  kf-entete {
    display: block;
    min-width: 0;
  }
  kf-vue-projet,
  kf-vue-personne,
  kf-mobile {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .ligne-mobile kf-carte {
    flex: 1;
  }
  .visuellement-cache {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  .panneau {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 16px 20px 24px;
    min-height: 100%;
  }
  .panneau.etroit {
    padding: 8px 12px 20px;
    gap: 10px;
  }
  .contenu {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }
  .hors-ligne .contenu {
    opacity: 0.72;
  }
  .message-central {
    padding: 48px 16px;
    text-align: center;
    color: var(--kf-texte-2);
    font-size: 16px;
  }

  /* En-tête */
  .entete {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
  }
  .entete h1 {
    margin: 0;
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  .etroit .entete {
    flex-wrap: nowrap;
    gap: 8px;
  }
  .etroit .entete h1 {
    font-size: 18px;
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .etroit .liste-vues {
    max-width: 40%;
    min-width: 0;
  }
  .espace {
    flex: 1;
  }
  .onglets-vues {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 2px;
    padding: 3px;
    background: var(--kf-surface-2);
    border-radius: 10px;
  }
  .onglets-vues button,
  .segment button {
    min-height: 38px;
    padding: 0 14px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .onglets-vues button[aria-current="page"],
  .segment button[aria-pressed="true"] {
    background: var(--kf-surface);
    color: var(--kf-texte);
    font-weight: 700;
    box-shadow: 0 1px 2px rgba(20, 32, 48, 0.12);
  }
  .segment {
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    background: var(--kf-surface-2);
    border-radius: 9px;
  }
  .segment button {
    min-height: 36px;
    padding: 0 10px;
  }
  .recherche {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 12px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
    border-radius: 10px;
    color: var(--kf-texte-2);
  }
  .recherche input {
    border: 0;
    outline: none;
    background: transparent;
    width: 180px;
    min-height: 40px;
  }
  .bouton {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 600;
  }
  .bouton.primaire {
    background: var(--kf-primaire);
    border-color: var(--kf-primaire);
    color: var(--kf-sur-primaire);
    font-weight: 700;
  }
  .bouton.succes {
    background: var(--kf-succes);
    border-color: var(--kf-succes);
    color: #ffffff;
    font-weight: 700;
  }
  .bouton.petit {
    min-height: 44px;
    padding: 0 10px;
    font-size: 13px;
  }
  .bouton-icone {
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    padding: 0;
  }
  .puce-etat {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 28px;
    padding: 2px 10px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--kf-alerte) 16%, var(--kf-surface));
    color: var(--kf-texte);
    font-size: 13px;
    font-weight: 600;
  }
  .puce-etat::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--kf-alerte);
  }
  .puce-etat:empty {
    display: none;
  }
  .qui {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-weight: 700;
    font-size: 16px;
  }
  .liste-vues {
    min-height: 44px;
    max-width: 60%;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    padding: 0 8px;
  }

  /* Bandeaux */
  .bandeau {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    padding: 10px 14px;
    border-radius: var(--kf-rayon);
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 600;
  }
  .bandeau.alerte {
    border-color: var(--kf-alerte);
    background: color-mix(in srgb, var(--kf-alerte) 10%, var(--kf-surface));
  }
  .bandeau.erreur {
    border-color: var(--kf-erreur);
    background: color-mix(in srgb, var(--kf-erreur) 10%, var(--kf-surface));
  }

  /* Filtres */
  .filtres {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
    padding: 10px 14px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
    border-radius: var(--kf-rayon);
  }
  .etiquette-filtre {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--kf-texte-2);
  }
  .groupe-puces {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .separateur {
    width: 1px;
    height: 24px;
    background: var(--kf-bordure);
  }
  .puce {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 12px;
    border-radius: 99px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-size: 13px;
    font-weight: 600;
  }
  .puce[aria-pressed="true"] {
    border-color: color-mix(in srgb, var(--kf-primaire) 45%, var(--kf-surface));
    background: color-mix(in srgb, var(--kf-primaire) 12%, var(--kf-surface));
    font-weight: 700;
  }
  .puce.avatar-seul {
    padding: 0 4px;
    border-radius: 50%;
    width: 44px;
    justify-content: center;
  }
  .compteur {
    margin-left: auto;
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .pastille {
    display: inline-block;
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .pastille.grande {
    width: 10px;
    height: 10px;
  }

  /* Tableau et colonnes */
  .defile-horizontal {
    overflow-x: auto;
    padding-bottom: 6px;
  }
  .grille {
    display: grid;
    grid-template-columns: repeat(5, minmax(180px, 1fr));
    gap: 12px;
    /* Colonnes de même hauteur : on peut déposer sous la dernière carte. */
    align-items: stretch;
  }
  .colonne {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 96px;
    padding: 10px;
    border-radius: 14px;
    background: var(--kf-surface-2);
    transition: opacity 0.15s;
  }
  .colonne.cellule {
    min-height: 72px;
    padding: 6px;
    border-radius: 10px;
  }
  .colonne.interdite {
    opacity: 0.4;
  }
  .colonne.survolee {
    outline: 2px dashed var(--kf-primaire);
    outline-offset: -2px;
  }
  .tete-colonne {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px;
  }
  .tete-colonne h2,
  .tete-colonne h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
  }
  .nombre {
    font-size: 13px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }
  .indication {
    margin-left: auto;
    font-size: 12px;
    color: var(--kf-texte-2);
  }
  .message-limite {
    padding: 6px 8px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--kf-erreur) 12%, var(--kf-surface));
    color: var(--kf-erreur);
    font-size: 12px;
    font-weight: 700;
  }
  .emplacement {
    height: 6px;
    border-radius: 3px;
    background: var(--kf-primaire);
  }
  .vide {
    padding: 10px;
    text-align: center;
    color: var(--kf-texte-2);
    font-size: 13px;
  }

  /* Couloirs */
  .couloirs {
    display: grid;
    grid-template-columns: 130px repeat(5, minmax(150px, 1fr));
    gap: 8px;
    align-items: stretch;
    min-width: 900px;
  }
  .couloirs .tete-colonnes {
    display: contents;
  }
  .couloirs .tete-colonnes > span {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    font-weight: 700;
  }
  .couloir {
    display: contents;
  }
  .tete-couloir {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 8px 6px;
    border-top: 1px solid var(--kf-bordure);
    font-weight: 700;
  }
  .tete-couloir .nom {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .badge-en-cours {
    padding: 2px 8px;
    border-radius: 99px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-size: 12px;
    font-weight: 700;
  }
  .badge-en-cours.atteint {
    border-color: var(--kf-erreur);
    background: color-mix(in srgb, var(--kf-erreur) 12%, var(--kf-surface));
    color: var(--kf-erreur);
  }
  .mention {
    font-size: 12px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }

  /* Cartes */
  .carte {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: var(--kf-rayon);
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    color: var(--kf-texte);
    box-shadow: 0 1px 2px rgba(20, 32, 48, 0.06);
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    touch-action: manipulation;
    cursor: pointer;
  }
  .carte[data-glisser] {
    cursor: grab;
  }
  .carte.idee {
    border: 1px dashed #a993d9;
  }
  .carte.envoi {
    opacity: 0.55;
    cursor: progress;
  }
  .carte.source {
    opacity: 0.35;
  }
  .carte.fantome {
    box-shadow: 0 12px 28px rgba(20, 32, 48, 0.28);
    opacity: 0.95;
  }
  .carte .ligne-projet {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }
  .prioritaire {
    margin-left: auto;
    padding: 1px 7px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--kf-erreur) 14%, var(--kf-surface));
    color: var(--kf-erreur);
    font-size: 11px;
    font-weight: 700;
  }
  .carte .titre {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .carte.faite .titre {
    color: var(--kf-texte-2);
  }
  .attente {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--kf-erreur);
  }
  .pied {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-height: 26px;
  }
  .avatars {
    display: flex;
    align-items: center;
    padding-right: 4px;
  }
  .avatars > * {
    margin-right: -4px;
  }
  .avatars .plus {
    margin-left: 8px;
    font-size: 12px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .groupe-a-prendre {
    padding: 2px 8px;
    border-radius: 99px;
    border: 1px dashed var(--kf-texte-2);
    background: var(--kf-fond);
    font-size: 12px;
    font-weight: 600;
  }
  .echeance {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }
  .echeance.en-retard {
    color: var(--kf-erreur);
    font-weight: 700;
  }
  .actions-carte {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .actions-carte .bouton {
    flex: 1;
  }

  /* Avatars */
  .avatar {
    display: inline-grid;
    place-items: center;
    flex: none;
    overflow: hidden;
    border-radius: 50%;
    border: 2px solid var(--kf-surface);
    font-weight: 700;
    line-height: 1;
  }
  .avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .avatar.pointille {
    border: 2px dashed var(--kf-texte-2);
    background: var(--kf-fond);
    color: var(--kf-texte-2);
  }

  /* Blocs À prendre, À valider */
  .bloc {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
    border-radius: var(--kf-rayon);
    border: 1px dashed var(--kf-texte-2);
    background: var(--kf-surface);
  }
  .bloc.a-valider {
    border-style: solid;
    border-color: #a993d9;
  }
  .bloc h2 {
    margin: 0;
    font-size: 16px;
  }
  .bloc .aide {
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .bloc .liste {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 10px;
  }
  .etroit .bloc .liste {
    grid-template-columns: 1fr;
  }
  .ligne-valider {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .ligne-valider .texte {
    flex: 1;
    min-width: 160px;
    display: flex;
    flex-direction: column;
  }
  .actions-valider {
    display: flex;
    gap: 6px;
  }
  .etroit .actions-valider {
    flex-basis: 100%;
  }
  .etroit .actions-valider .bouton {
    flex: 1;
  }
  .ligne-valider .genre {
    font-size: 12px;
    font-weight: 700;
    color: #7650c4;
  }

  /* Vue projet et vue personne */
  .entete-projet {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 24px;
    padding: 12px 14px;
    border-radius: var(--kf-rayon);
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .entete-projet h2 {
    margin: 0;
    font-size: 20px;
  }
  .icone-projet {
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    color: #ffffff;
    font-weight: 700;
  }
  .avancement {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 200px;
  }
  .barre {
    height: 8px;
    border-radius: 4px;
    background: var(--kf-surface-2);
    overflow: hidden;
  }
  .barre > span {
    display: block;
    height: 100%;
    background: var(--kf-succes);
  }
  .onglets-projets {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .onglets-projets button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 600;
  }
  .onglets-projets button[aria-selected="true"] {
    border-color: var(--kf-primaire);
    font-weight: 700;
  }
  .onglets-projets .nombre-ouverts {
    padding: 0 6px;
    border-radius: 99px;
    background: var(--kf-surface-2);
    font-size: 12px;
  }
  .titre-mes-taches {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 12px;
  }
  .titre-mes-taches h2 {
    margin: 0;
    font-size: 22px;
  }

  /* Téléphone */
  .onglets-colonnes {
    display: flex;
    gap: 2px;
    padding: 3px;
    background: var(--kf-surface-2);
    border-radius: 10px;
    overflow-x: auto;
  }
  .onglets-colonnes button {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 64px;
    min-height: 52px;
    padding: 4px 6px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    font-size: 13px;
    font-weight: 600;
  }
  .onglets-colonnes button[aria-selected="true"] {
    background: var(--kf-surface);
    font-weight: 700;
    box-shadow: 0 1px 2px rgba(20, 32, 48, 0.12);
  }
  .onglets-colonnes button.survolee {
    outline: 2px dashed var(--kf-primaire);
  }
  .onglets-colonnes button.interdite {
    opacity: 0.4;
  }
  .liste-mobile {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 120px;
  }
  .ligne-mobile {
    display: flex;
    align-items: stretch;
    gap: 8px;
  }
  .ligne-mobile .carte {
    flex: 1;
    min-width: 0;
  }
  .bouton-rapide {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    flex: none;
    width: 68px;
    border-radius: var(--kf-rayon);
    border: 0;
    color: #ffffff;
    font-weight: 700;
  }
  .bouton-rapide.go {
    background: #b56f00;
  }
  .bouton-rapide.fini {
    background: var(--kf-succes);
  }

  /* Qui es-tu ? */
  .qui-es-tu {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 28px;
    padding: 32px 16px;
    text-align: center;
  }
  .qui-es-tu h1 {
    margin: 0;
    font-size: 34px;
  }
  .enfants {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 24px;
  }
  .bouton-enfant {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    min-width: 180px;
    padding: 20px 24px;
    border-radius: 20px;
    border: 2px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .bouton-enfant .prenom {
    font-size: 22px;
    font-weight: 700;
  }
  .bouton-enfant .taches {
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .note-ecran {
    color: var(--kf-texte-2);
  }

  /* Dialogues */
  dialog {
    max-width: min(560px, calc(100vw - 24px));
    width: 100%;
    padding: 0;
    border: 1px solid var(--kf-bordure);
    border-radius: 16px;
    background: var(--kf-surface);
    color: var(--kf-texte);
  }
  dialog::backdrop {
    background: rgba(10, 16, 24, 0.45);
  }
  .dialogue {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px;
  }
  .dialogue h2 {
    margin: 0;
    font-size: 18px;
    overflow-wrap: anywhere;
  }
  .dialogue label {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-weight: 600;
  }
  .dialogue input {
    min-height: 44px;
    padding: 0 10px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-fond);
  }
  .dialogue .boutons {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }
  .dialogue .erreur {
    color: var(--kf-erreur);
    font-weight: 600;
  }
  .champs-apercu {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 6px 14px;
    margin: 0;
  }
  .champs-apercu dt {
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .champs-apercu dd {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .description {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    padding: 10px;
    border-radius: 10px;
    background: var(--kf-fond);
  }
  .historique {
    font-size: 12px;
    color: var(--kf-texte-2);
  }
  .liste-vues-enregistrees {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .liste-vues-enregistrees li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .liste-vues-enregistrees .nom {
    flex: 1;
    min-width: 120px;
    font-weight: 600;
  }

  /* Notifications */
  .notifications {
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 900;
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: min(420px, calc(100vw - 32px));
  }
  .notification {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px 14px;
    border-radius: var(--kf-rayon);
    border-left: 4px solid var(--kf-erreur);
    background: var(--kf-surface);
    box-shadow: 0 8px 24px rgba(20, 32, 48, 0.2);
  }
  .notification .texte {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .notification strong {
    font-size: 15px;
  }
  /* ------------------------------------------------------------------ */
  /* P1-d : picto, étoile, création, fiche ticket, Paramètres            */

  kf-fiche,
  kf-parametres,
  kf-param-membres,
  kf-param-groupes,
  kf-param-projets,
  kf-selecteur-picto,
  kf-recherche-icone,
  kf-markdown,
  kf-confirmation-inline {
    display: block;
    min-width: 0;
  }
  kf-param-options {
    display: contents;
  }
  kf-icone {
    display: inline-flex;
    align-items: center;
  }
  .aide {
    font-size: 12px;
    font-weight: 400;
    color: var(--kf-texte-2);
  }
  .mono {
    font-family: ui-monospace, "JetBrains Mono", Consolas, monospace;
    font-size: 12px;
  }
  .espace {
    flex: 1;
  }
  .erreur-champ {
    color: var(--kf-erreur);
    font-size: 13px;
    font-weight: 600;
  }
  .champ[aria-invalid="true"],
  .segment-fiche[aria-invalid="true"],
  .grille-pictos[aria-invalid="true"] {
    outline: 2px solid var(--kf-erreur);
    outline-offset: 1px;
  }
  .badge-bientot {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 99px;
    background: var(--kf-surface-2);
    color: var(--kf-texte-2);
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .bouton.danger {
    background: var(--kf-erreur);
    border-color: var(--kf-erreur);
    color: #ffffff;
    font-weight: 700;
  }
  .bouton.texte-erreur {
    color: var(--kf-erreur);
  }
  .champ {
    min-height: 44px;
    padding: 0 10px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-fond);
    color: var(--kf-texte);
    font: inherit;
    width: 100%;
  }
  textarea.champ {
    padding: 10px;
    resize: vertical;
    min-height: 88px;
    line-height: 1.45;
  }

  /* Carte : picto et étoile */
  .ligne-titre-carte {
    display: flex;
    align-items: flex-start;
    gap: 6px;
  }
  .ligne-titre-carte .titre {
    flex: 1;
    min-width: 0;
  }
  .picto {
    flex: none;
    font-size: 20px;
    line-height: 1.1;
    --mdc-icon-size: 20px;
    color: var(--kf-texte-2);
  }
  .picto-projet:empty {
    display: none;
  }
  .etoile {
    flex: none;
    color: #b07a00;
    font-size: 15px;
    line-height: 1.35;
  }
  h2 .picto {
    margin-right: 6px;
  }

  /* Boutons de création */
  .bouton-plus {
    margin-left: auto;
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    min-width: 32px;
    border-radius: 8px;
    border: 1px dashed var(--kf-bordure);
    background: transparent;
    color: var(--kf-texte-2);
    font-size: 20px;
    font-weight: 700;
    line-height: 1;
    padding: 0;
  }
  .couloirs .bouton-plus {
    width: 28px;
    height: 28px;
    min-width: 28px;
    margin-left: 6px;
  }
  .bouton-flottant {
    position: fixed;
    right: 18px;
    bottom: max(18px, env(safe-area-inset-bottom));
    z-index: 800;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    border: 0;
    background: var(--kf-primaire);
    color: var(--kf-sur-primaire);
    font-size: 30px;
    font-weight: 600;
    line-height: 1;
    box-shadow: 0 6px 18px rgba(20, 32, 48, 0.3);
  }
  .bouton-icone.roue {
    color: var(--kf-texte-2);
  }

  /* Fiche ticket */
  dialog.fiche {
    max-width: min(760px, calc(100vw - 24px));
    max-height: calc(100dvh - 24px);
    overflow: hidden;
  }
  dialog.fiche.simplifiee {
    max-width: min(560px, calc(100vw - 24px));
  }
  .fiche-form {
    display: flex;
    flex-direction: column;
    max-height: calc(100dvh - 26px);
  }
  .fiche-tete {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 18px;
    border-bottom: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .fiche-tete h2 {
    margin: 0;
    flex: 1;
    font-size: 17px;
  }
  .projet-fiche {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .fiche-corps {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px 18px;
    overflow-y: auto;
  }
  .fiche-pied {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 12px 18px;
    border-top: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .fiche-pied kf-confirmation-inline {
    flex: 1;
  }
  .champ-fiche {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    border: 0;
    margin: 0;
    padding: 0;
  }
  .champ-fiche > label,
  .etiquette-champ {
    font-weight: 700;
    font-size: 13px;
  }
  .rang-fiche {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 12px;
  }
  .rang-fiche.trois {
    grid-template-columns: 1fr 1fr 1fr;
  }
  .ligne-titre {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .picto-grand {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 12px;
    background: var(--kf-surface-2);
    font-size: 28px;
    --mdc-icon-size: 28px;
  }
  .ligne-echeance {
    display: flex;
    gap: 6px;
  }
  .ligne-echeance input[type="time"] {
    max-width: 120px;
  }
  .segment-fiche {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--kf-surface-2);
  }
  .segment-fiche button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 12px;
    border: 1px solid transparent;
    border-radius: 9px;
    background: transparent;
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .segment-fiche button[aria-checked="true"] {
    background: var(--kf-surface);
    color: var(--kf-texte);
    font-weight: 700;
    box-shadow: 0 1px 2px rgba(20, 32, 48, 0.12);
  }
  .segment-fiche.petit button {
    min-height: 36px;
    padding: 0 8px;
    font-size: 12px;
  }
  .puce.membre {
    padding-left: 4px;
  }
  .ou-groupe {
    margin: 0 4px;
  }
  .tete-description {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .onglets-description {
    display: flex;
    gap: 4px;
  }
  .onglets-description button {
    min-height: 36px;
    padding: 0 10px;
    border: 1px solid var(--kf-bordure);
    border-radius: 8px;
    background: var(--kf-surface);
    font-size: 13px;
  }
  .onglets-description button[aria-selected="true"] {
    border-color: var(--kf-primaire);
    color: var(--kf-primaire);
    font-weight: 700;
  }
  .apercu-markdown {
    min-height: 88px;
  }
  .texte-sauve {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .puce-etiquette {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 36px;
    padding: 0 4px 0 12px;
    border-radius: 99px;
    background: var(--kf-surface-2);
    font-size: 13px;
    font-weight: 600;
  }
  .puce-etiquette .retirer {
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    font-size: 16px;
  }
  .champ.etiquette {
    width: auto;
    flex: 1;
    min-width: 140px;
  }
  .conflit-fiche {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .succes-idee {
    margin: 24px 0;
    text-align: center;
    font-size: 20px;
    font-weight: 700;
  }
  .aide-nature {
    margin-top: -2px;
  }

  /* Plein écran sur téléphone (fiche, formulaire simplifié, aperçu) */
  dialog.plein-ecran {
    width: 100vw;
    max-width: 100vw;
    height: 100dvh;
    max-height: 100dvh;
    margin: 0;
    border: 0;
    border-radius: 0;
  }
  dialog.plein-ecran .fiche-form {
    height: 100dvh;
    max-height: 100dvh;
  }
  dialog.plein-ecran .fiche-tete {
    position: sticky;
    top: 0;
    z-index: 1;
  }
  dialog.plein-ecran .fiche-tete .fermer {
    width: 44px;
    height: 44px;
  }
  dialog.plein-ecran .fiche-corps {
    flex: 1;
  }
  dialog.plein-ecran .fiche-pied {
    position: sticky;
    bottom: 0;
    padding-bottom: max(16px, env(safe-area-inset-bottom));
  }
  dialog.plein-ecran .rang-fiche,
  dialog.plein-ecran .rang-fiche.trois {
    grid-template-columns: 1fr;
  }

  /* Sélecteur de picto et recherche d'icônes */
  .selecteur-picto {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .grille-pictos {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .picto-choix {
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-size: 22px;
    padding: 0;
    --mdc-icon-size: 22px;
  }
  .picto-choix[aria-checked="true"],
  .grille-pictos .aucun[aria-checked="true"] {
    border: 2px solid var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 12%, var(--kf-surface));
  }
  .recherche-icone {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    border-radius: 12px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-fond);
  }
  .grille-icones {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 6px;
    max-height: 240px;
    overflow-y: auto;
  }
  .icone-choix {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 8px;
    border-radius: 8px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    text-align: left;
    font-size: 12px;
  }
  .icone-choix[aria-selected="true"] {
    border-color: var(--kf-primaire);
  }
  .nom-icone {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Markdown */
  .markdown > :first-child {
    margin-top: 0;
  }
  .markdown > :last-child {
    margin-bottom: 0;
  }
  .markdown p,
  .markdown ul,
  .markdown ol {
    margin: 0 0 8px;
  }
  .markdown ul,
  .markdown ol {
    padding-left: 22px;
  }
  .markdown li.case {
    list-style: none;
    margin-left: -18px;
  }
  .md-case {
    margin-right: 6px;
  }
  .markdown code {
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--kf-surface-2);
    font-size: 0.92em;
  }
  .markdown a {
    color: var(--kf-primaire);
  }
  .description .markdown {
    white-space: normal;
  }

  /* Confirmation dans la page */
  .confirmation-inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid var(--kf-erreur);
    background: color-mix(in srgb, var(--kf-erreur) 8%, var(--kf-surface));
  }
  .confirmation-inline p {
    margin: 0;
    font-weight: 600;
  }
  .confirmation-inline .boutons {
    display: flex;
    gap: 8px;
  }

  /* Paramètres */
  .parametres {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .tete-parametres {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
  }
  .tete-parametres h1 {
    margin: 0;
    font-size: 22px;
  }
  .grille-parametres {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 520px), 1fr));
    gap: 16px;
    align-items: start;
  }
  kf-param-membres {
    order: 1;
  }
  .carte-param.ecrans {
    order: 2;
  }
  kf-param-groupes {
    order: 3;
  }
  kf-param-projets {
    order: 4;
  }
  .carte-param.options {
    order: 5;
  }
  /* P2-b : notifications aux parents, dans la colonne des options */
  kf-param-notifications {
    order: 6;
  }
  kf-param-archives {
    order: 7;
  }
  /* P2-a : archivage des membres et des groupes, entités des projets */
  .refus-param {
    flex-direction: column;
    align-items: flex-start;
  }
  .liste-ouverts {
    font-weight: 500;
  }
  .liste-ouverts ul {
    margin: 4px 0 0;
    padding-left: 20px;
  }
  .archive-grise kf-avatar {
    opacity: 0.55;
    filter: grayscale(1);
  }
  .archive-grise .nom-param {
    color: var(--kf-texte-2);
  }
  .sous-titre-param {
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--kf-texte-2);
  }
  .ligne-projet-param > button {
    margin-left: auto;
  }
  /* Sous la ligne du projet (dernière ligne du flex, sous le nom). */
  .entite-todo {
    order: 10;
    flex-basis: 100%;
    padding-left: 34px;
    color: var(--kf-texte-2);
    font-size: 12px;
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  .carte-param {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px;
    border-radius: var(--kf-rayon);
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .tete-param {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .tete-param h2 {
    margin: 0;
    font-size: 17px;
  }
  .ligne-param {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
    padding: 8px 0;
    border-top: 1px solid var(--kf-bordure);
  }
  .ligne-param > button:last-child {
    margin-left: auto;
  }
  .nom-param {
    flex: 1;
    min-width: 120px;
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-weight: 700;
  }
  .detail-param {
    color: var(--kf-texte-2);
    font-size: 12px;
    font-weight: 500;
  }
  .badge-role {
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 11px;
    font-weight: 700;
    background: color-mix(in srgb, var(--kf-primaire) 14%, var(--kf-surface));
    color: var(--kf-primaire);
  }
  .badge-role.enfant {
    background: color-mix(in srgb, #7650c4 16%, var(--kf-surface));
    color: #7650c4;
  }
  .nature-ligne {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .icone-projet-param {
    --mdc-icon-size: 20px;
  }
  .formulaire-param {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
    border-radius: 12px;
    background: var(--kf-fond);
  }
  .formulaire-param .boutons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .palette {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .pastille-couleur {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: 2px solid var(--kf-surface);
    box-shadow: 0 0 0 1px var(--kf-bordure);
    padding: 0;
  }
  .pastille-couleur[aria-checked="true"] {
    box-shadow: 0 0 0 3px var(--kf-texte);
  }
  .couleur-libre {
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    background: transparent;
  }
  .choix-avatar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .avatar-choix {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 52px;
    padding: 4px 12px 4px 6px;
    border-radius: 12px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 600;
  }
  .avatar-choix[aria-checked="true"] {
    border: 2px solid var(--kf-primaire);
  }
  /* P3-b : grille des avatars kawaii (8 colonnes, 4 au téléphone). */
  kf-choix-avatar {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .grille-kawaii {
    flex: 1 1 100%;
    display: grid;
    grid-template-columns: repeat(auto-fill, 52px);
    max-width: 486px;
    gap: 10px;
  }
  .etroit .grille-kawaii {
    grid-template-columns: repeat(4, 52px);
  }
  .kawaii-choix {
    position: relative;
    width: 52px;
    height: 52px;
    padding: 2px;
    border-radius: 50%;
    border: 2px solid var(--kf-surface);
  }
  .kawaii-choix img {
    width: 100%;
    height: 100%;
    display: block;
  }
  .coche-kawaii {
    position: absolute;
    right: -4px;
    bottom: -4px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 2px solid var(--kf-surface);
    display: grid;
    place-items: center;
    color: #ffffff;
    font-size: 11px;
    font-weight: 800;
  }
  .ligne-lien,
  .ligne-icone {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .cases {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 8px 14px;
  }
  .case-membre {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    font-weight: 600;
  }
  .case-membre input {
    width: 20px;
    height: 20px;
  }
  .liste-ecrans {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .case-ecran {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    min-height: 48px;
    padding: 6px 12px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    text-align: left;
  }
  .case-ecran .boite {
    width: 20px;
    height: 20px;
    border-radius: 5px;
    border: 2px solid var(--kf-texte-2);
  }
  .case-ecran[aria-checked="true"] .boite {
    background: var(--kf-primaire);
    border-color: var(--kf-primaire);
  }
  .case-ecran.non-conforme {
    border-color: var(--kf-erreur);
  }
  .explication-ecran {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 4px 12px;
    margin: 0;
    font-size: 13px;
  }
  .explication-ecran dt {
    font-weight: 700;
  }
  .explication-ecran dd {
    margin: 0;
  }
  .ligne-option {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    padding: 10px 0;
    border-top: 1px solid var(--kf-bordure);
  }
  .texte-option {
    flex: 1;
    min-width: 200px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .ligne-nombre {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
  }
  .nombre-option {
    width: 84px;
  }
  .interrupteur {
    position: relative;
    flex: none;
    width: 52px;
    height: 32px;
    border-radius: 99px;
    border: 0;
    background: #b8c1cc;
    padding: 0;
  }
  .interrupteur span {
    position: absolute;
    top: 4px;
    left: 4px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #ffffff;
    transition: left 0.15s;
  }
  .interrupteur[aria-checked="true"] {
    background: var(--kf-succes);
  }
  .interrupteur[aria-checked="true"] span {
    left: 24px;
  }
  .etroit .grille-parametres {
    grid-template-columns: 1fr;
  }
  /* P2-b : notifications, relance échue, auteur système */
  .ligne-notif-parent {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 0;
    border-top: 1px solid var(--kf-bordure);
  }
  .tete-notif-parent {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
  }
  .cases-notif {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .case-notif {
    min-height: 44px;
  }
  .case-notif:disabled {
    opacity: 0.6;
  }
  .notif-membre {
    display: block;
    font-size: 12px;
    color: var(--kf-texte-2);
  }
  .relance-echue {
    display: inline-flex;
    align-self: flex-start;
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 12px;
    font-weight: 700;
    color: var(--kf-texte);
    background: color-mix(in srgb, var(--kf-alerte) 22%, var(--kf-surface));
    border: 1px solid var(--kf-alerte);
  }
  dd.relance-echue {
    font-weight: 700;
  }
  .cree-par-automatisation {
    font-style: italic;
  }
  /* P3-a : tâches récurrentes (section « Répéter », carte, aperçu, Paramètres) */
  .repeter {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .segment-fiche.frequences button svg,
  .titre-recurrent svg,
  .arreter-repetition svg,
  .reprendre-repetition svg {
    flex: none;
    vertical-align: -3px;
    margin-right: 4px;
  }
  .section-repeter {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 14px;
    border: 1px solid var(--kf-bordure);
    border-radius: var(--kf-rayon);
    background: color-mix(in srgb, var(--kf-primaire) 4%, var(--kf-surface));
  }
  .choix-bases {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .choix-base {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-height: 44px;
    padding: 8px 12px;
    border: 1px solid var(--kf-bordure);
    border-radius: 10px;
    background: var(--kf-surface);
    text-align: left;
  }
  .choix-base[aria-checked="true"] {
    border: 2px solid var(--kf-primaire);
    padding: 7px 11px;
  }
  .ligne-intervalle {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-weight: 600;
  }
  .ligne-intervalle[aria-invalid="true"] {
    outline: 2px solid var(--kf-erreur);
    outline-offset: 2px;
    border-radius: 8px;
  }
  .bouton-rond {
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 1px solid var(--kf-bordure);
    border-radius: 50%;
    background: var(--kf-surface);
    font-size: 18px;
    font-weight: 700;
    line-height: 1;
  }
  .bouton-rond.petit {
    width: 36px;
    height: 36px;
    font-size: 16px;
  }
  .valeur-intervalle {
    min-width: 24px;
    text-align: center;
    font-size: 16px;
    font-weight: 700;
  }
  .champ.court {
    width: auto;
    max-width: 160px;
  }
  .jours-semaine {
    display: flex;
    flex-wrap: nowrap;
    gap: 6px;
  }
  .jours-semaine[aria-invalid="true"] {
    outline: 2px solid var(--kf-erreur);
    outline-offset: 2px;
    border-radius: 99px;
  }
  .jour {
    flex: none;
    width: 36px;
    height: 36px;
    border: 1px solid var(--kf-bordure);
    border-radius: 50%;
    background: var(--kf-surface);
    color: var(--kf-texte-2);
    font-weight: 700;
  }
  .jour[aria-pressed="true"] {
    border-color: var(--kf-primaire);
    background: var(--kf-primaire);
    color: var(--kf-sur-primaire);
  }
  .rang-fiche.deux-egaux {
    grid-template-columns: 1fr 1fr;
  }
  .ordre {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .ordre-rotation {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .rang-rotation {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 99px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
  }
  .rang-rotation .qui {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0 4px;
    font-size: 13px;
    font-weight: 600;
  }
  .resume-repeter {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: 10px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
  }
  .resume-en-clair {
    margin: 0;
    font-weight: 700;
  }
  .prochaines {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
    min-height: 32px;
    transition: opacity 0.2s;
  }
  .prochaines.calcul {
    opacity: 0.5;
  }
  .puce-date {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 2px 10px 2px 4px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--kf-primaire) 10%, var(--kf-surface));
    font-size: 13px;
    font-weight: 600;
  }
  .ligne-regle {
    margin: 0;
  }
  .case-recalcul {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    min-height: 44px;
  }
  .case-recalcul input {
    width: 20px;
    height: 20px;
    margin-top: 2px;
  }
  .mention-partages {
    margin: 0;
  }
  .colonne-fixee {
    margin-top: -2px;
  }
  fieldset.cette-carte {
    gap: 12px;
    padding: 12px;
    border: 1px dashed var(--kf-bordure);
    border-radius: var(--kf-rayon);
  }
  fieldset.cette-carte > legend {
    padding: 0 6px;
  }
  .repetition-terminee {
    align-self: center;
  }
  .carte .recurrent {
    display: inline-flex;
    align-items: center;
    color: var(--kf-texte-2);
  }
  .ligne-recurrence {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }
  .liste-regles {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ligne-regle.ligne-param {
    align-items: flex-start;
  }
  .picto-regle {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: var(--kf-surface-2);
    font-size: 20px;
  }
  .texte-regle {
    flex: 1;
    min-width: 180px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .badge-etat {
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 11px;
    font-weight: 700;
    background: var(--kf-surface-2);
    color: var(--kf-texte-2);
  }
  .badge-etat.active {
    background: color-mix(in srgb, var(--kf-succes) 16%, var(--kf-surface));
    color: var(--kf-succes);
  }
  .boutons-regle {
    display: flex;
    gap: 6px;
  }
  /* Reprise d'une règle terminée : éditeur de la fin, sous la ligne. */
  .reprise-fin {
    flex: 1 1 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    border: 1px dashed var(--kf-bordure);
    border-radius: var(--kf-rayon);
  }
  .reprise-fin .aide {
    margin: 0;
  }
  .reprise-fin .boutons-regle {
    flex-wrap: wrap;
  }
  .reprise-fin .segment-fiche.fins button {
    flex: 1 1 auto;
    justify-content: center;
  }
  .lien {
    align-self: flex-start;
    min-height: 32px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--kf-primaire);
    font-weight: 600;
    text-decoration: underline;
  }
  /* Téléphone : une colonne, sélecteurs à la ligne (2 × 2), 7 jours sur une ligne. */
  dialog.plein-ecran .segment-fiche.frequences button,
  dialog.plein-ecran .segment-fiche.modes-qui button,
  dialog.plein-ecran .segment-fiche.fins button {
    flex: 1 1 calc(50% - 4px);
    justify-content: center;
  }
  dialog.plein-ecran .choix-bases,
  dialog.plein-ecran .rang-fiche.deux-egaux {
    grid-template-columns: 1fr;
  }
  dialog.plein-ecran .section-repeter {
    padding: 12px 10px;
  }
`;E(`kf-icone`,class extends k{static properties={icone:{type:String},repli:{type:String}};constructor(){super(),this.icone=``,this.repli=``}render(){return this.icone&&customElements.get(`ha-icon`)?y`<ha-icon .icon=${this.icone}></ha-icon>`:this.repli?y`<span aria-hidden="true">${this.repli}</span>`:x}});var en=/^(?:https:\/\/|\/local\/|\/api\/image\/)[^\s"'<>\\()]+$/;function tn(e){return e.trim().split(/\s+/).filter(Boolean).slice(0,2).map(e=>[...e][0]?.toUpperCase()??``).join(``)}E(`kf-avatar`,class extends k{static properties={membre:{attribute:!1},taille:{type:Number},pointille:{type:Boolean},texte:{type:String}};constructor(){super(),this.membre=null,this.taille=28,this.pointille=!1,this.texte=``}render(){let e=this.membre,t=`${this.taille}px`,n=`${Math.max(10,Math.round(this.taille*.38))}px`;if(!e)return y`<span
        class="avatar ${this.pointille?`pointille`:``}"
        style=${j({width:t,height:t,fontSize:n})}
        aria-hidden="true"
        >${this.texte}</span
      >`;let r=N(e.couleur),i=j({width:t,height:t,fontSize:n,background:`color-mix(in srgb, ${r} 22%, var(--kf-surface))`,boxShadow:`0 0 0 1.5px ${r}`,color:`var(--kf-texte)`}),a=e.avatar??``,o=Zt(e.avatar_kawaii),s;return s=o?y`<img class="kawaii-img" src=${o} alt="" />`:en.test(a)&&!a.split(/[?#]/)[0].split(`/`).includes(`..`)?y`<img src=${a} alt="" loading="lazy" />`:a.startsWith(`mdi:`)?y`<kf-icone .icone=${a} .repli=${tn(e.prenom)}></kf-icone>`:tn(e.prenom),y`<span class="avatar" style=${i} title=${e.prenom} aria-hidden="true"
      >${s}</span
    >`}});var nn=/^mdi:[a-z0-9-]+$/,rn=`\\p{Extended_Pictographic}[\\uFE0E\\uFE0F]?[\\u{1F3FB}-\\u{1F3FF}]?(?:[\\u{E0020}-\\u{E007E}]+\\u{E007F})?`,an=RegExp(`^(?:${rn}(?:\\u200D${rn})*|[\\u{1F1E6}-\\u{1F1FF}]{2}|[0-9#*]\\uFE0F?\\u20E3)$`,`u`);function on(e){let t=Intl.Segmenter;return t?[...new t(`fr`,{granularity:`grapheme`}).segment(e)].length:+!!e}function sn(e){return typeof e==`string`?nn.test(e)?!0:[...e].length<=32&&an.test(e)&&on(e)===1:!1}function P(e){return!e||!sn(e)?null:e.startsWith(`mdi:`)?`mdi`:`emoji`}function cn(e){return nn.test(e)}function ln(e,t,n){let r=t.projets.get(e.projet),i=P(e.picto),a=i===`emoji`?e.picto:i===`mdi`&&e.picto?y`<kf-icone .icone=${e.picto} .repli=${e.picto.slice(4)}></kf-icone>`:y`<kf-icone .icone=${r?.icone??`mdi:clipboard-text-outline`}></kf-icone>`,o=N(r?.couleur);return y`<span
    class="vignette-modele"
    aria-hidden="true"
    style=${j({width:`${n}px`,height:`${n}px`,background:`${o}1f`,color:o})}
    >${a}</span
  >`}E(`kf-menu-modeles`,class extends k{static properties={ctx:{attribute:!1},modeles:{attribute:!1},choisirInitial:{attribute:!1},_choisi:{state:!0},_membres:{state:!0},_echeance:{state:!0}};surAppliquer=()=>void 0;surGerer=()=>void 0;surFermer=()=>void 0;constructor(){super(),this.modeles=[],this.choisirInitial=null,this._choisi=null,this._membres=[],this._echeance={type:`aucune`,jours:null}}firstUpdated(){if(this.choisirInitial){let e=this.modeles.find(e=>e.id===this.choisirInitial);e&&this._ouvrirChoix(e)}this._focusTitre()}_focusTitre(){this.updateComplete.then(()=>{this.querySelector(this._choisi?`.titre-choisir`:`.titre-feuille`)?.focus()})}_ouvrirChoix(e){this._choisi=e.id,this._membres=Ot(e,this.ctx.etat).filter(e=>e.coche).map(e=>e.membre.id),this._echeance={...e.echeance},this._focusTitre()}_retour(){let e=this._choisi;this._choisi=null,this.updateComplete.then(()=>{this.querySelector(`[data-choisir="${e}"]`)?.focus()})}_basculer(e){this._membres=this._membres.includes(e)?this._membres.filter(t=>t!==e):[...this.ctx.etat.membres.keys()].filter(t=>t===e||this._membres.includes(t))}_surTouche=e=>{e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),this.surFermer())};_ligne(e){let{etat:t,actif:n}=this.ctx,r=Dt(e,t),i=!n||r!==null;return y`<li class="ligne-modele ${r?`grisee`:``}" data-modele=${e.id}>
      <button
        type="button"
        class="appliquer-modele"
        ?disabled=${i}
        @click=${()=>this.surAppliquer(e.id,{})}
      >
        ${ln(e.contenu,t,42)}
        <span class="textes-modele">
          <span class="nom-modele">${e.nom}</span>
          <span class="resume-modele">${r??wt(e,t)}</span>
        </span>
      </button>
      <button
        type="button"
        class="choisir-modele"
        data-choisir=${e.id}
        aria-label=${w.modeles.feuille.choisirAria(e.nom)}
        ?disabled=${i}
        @click=${()=>this._ouvrirChoix(e)}
      >
        ${w.modeles.feuille.choisir}
      </button>
    </li>`}_liste(){let e=w.modeles.feuille;return this.modeles.length?y`<p class="consigne-modeles">${e.consigne}</p>
      <ul class="liste-modeles">
        ${this.modeles.map(e=>this._ligne(e))}
      </ul>`:y`<div class="feuille-vide">
        <p>${e.vide}</p>
        <button type="button" class="lien" @click=${()=>this.surGerer()}>${e.creerUn}</button>
      </div>`}_choix(e){let{etat:t,actif:n}=this.ctx,r=w.modeles.choisir,i=e.pour===`groupe`,a=Mt(e,this._membres,t),o=n&&(i||this._membres.length>0);return y`<div class="encadre-choisir">
      <h3 class="titre-choisir" tabindex="-1" id="titre-choisir">
        ${e.contenu.picto&&!e.contenu.picto.startsWith(`mdi:`)?y`<span aria-hidden="true">${e.contenu.picto}</span> `:x}${e.nom}
      </h3>
      ${i?y`<p class="pour-groupe">${r.pourGroupe(t.groupes.get(e.contenu.groupe??``)?.nom??``)}</p>`:y`<span class="intitule-choisir">${e.pour===`ensemble`?r.ensemble:r.pourChacun}</span>
            <div class="puces-membres">
              ${Ot(e,t).map(({membre:e})=>{let t=this._membres.includes(e.id);return y`<button
                  type="button"
                  class="puce-membre"
                  data-membre=${e.id}
                  aria-pressed=${t?`true`:`false`}
                  style="--couleur-membre: ${e.couleur}"
                  @click=${()=>this._basculer(e.id)}
                >
                  <kf-avatar .membre=${e} .taille=${30}></kf-avatar>${e.prenom}
                </button>`})}
            </div>`}
      <span class="intitule-choisir" id="echeance-choisir">${r.echeance}</span>
      <div class="segments" role="radiogroup" aria-labelledby="echeance-choisir">
        ${kt(e).map(e=>{let t=At(e,this._echeance),n=e.type===`dans_n_jours`?r.segments.dans_n_jours(e.jours??1):r.segments[e.type];return y`<button
            type="button"
            role="radio"
            class="segment"
            data-echeance=${e.type}
            aria-checked=${t?`true`:`false`}
            @click=${()=>this._echeance={...e}}
          >
            ${n}
          </button>`})}
      </div>
      <div class="actions-choisir">
        <button type="button" class="bouton retour-choisir" @click=${()=>this._retour()}>${r.retour}</button>
        <button
          type="button"
          class="bouton primaire creer-choisi"
          aria-disabled=${o?`false`:`true`}
          @click=${()=>{o&&this.surAppliquer(e.id,jt(e,this._membres,this._echeance))}}
        >
          ${a}
        </button>
      </div>
    </div>`}render(){let e=w.modeles.feuille,t=this._choisi?this.modeles.find(e=>e.id===this._choisi):void 0,n=this.ctx.etroit;return y`<div class="voile-modeles ${n?``:`transparent`}" @click=${()=>this.surFermer()}></div>
      <section
        class="feuille-modeles ${n?`feuille-bas`:`dialogue-modeles`}"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-feuille-modeles"
        @keydown=${this._surTouche}
      >
        ${n?y`<span class="poignee-feuille" aria-hidden="true"></span>`:x}
        <div class="tete-feuille">
          <h2 class="titre-feuille" id="titre-feuille-modeles" tabindex="-1">${e.titre}</h2>
          <button type="button" class="lien gerer-modeles" @click=${()=>this.surGerer()}>${e.gerer}</button>
          <button type="button" class="fermer-invisible" aria-label=${e.fermer} @click=${()=>this.surFermer()}>
            ${e.fermer}
          </button>
        </div>
        ${t?this._choix(t):this._liste()}
      </section>`}});var{I:un}=ze,dn=e=>e,fn=e=>e.strings===void 0,pn=()=>document.createComment(``),mn=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new un(r.insertBefore(pn(),i),r.insertBefore(pn(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=dn(e).nextSibling;dn(r).insertBefore(e,i),e=t}}}return n},F=(e,t,n=e)=>(e._$AI(t,n),e),hn={},gn=(e,t=hn)=>e._$AH=t,_n=e=>e._$AH,vn=e=>{e._$AR(),e._$AA.remove()},I=Ut(class extends Wt{constructor(e){if(super(e),e.type!==A.PROPERTY&&e.type!==A.ATTRIBUTE&&e.type!==A.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!fn(e))throw Error("`live` bindings can only contain a single expression")}render(e){return e}update(e,[t]){if(t===b||t===x)return t;let n=e.element,r=e.name;if(e.type===A.PROPERTY){if(t===n[r])return b}else if(e.type===A.BOOLEAN_ATTRIBUTE){if(!!t===n.hasAttribute(r))return b}else if(e.type===A.ATTRIBUTE&&n.getAttribute(r)===t+``)return b;return gn(e),t}});function L(e){if(e&&!e.open){if(typeof e.showModal==`function`)try{e.showModal();return}catch{}e.setAttribute(`open`,``)}}function yn(e){return e.target instanceof HTMLDialogElement}function bn(e,t){return`${e}:${t}`}function xn(e){return new Map(e.map(e=>[e.id,e]))}function Sn(e){return{protocole:e.protocole,moi:e.moi,reglages:e.reglages,membres:xn(e.membres),groupes:xn(e.groupes),projets:xn(e.projets),tickets:xn(e.tickets),recurrences:xn(e.recurrences??[]),pierresTombales:/* @__PURE__ */ new Map,etoiles:new Map(Object.entries(e.etoiles??{})),gains:/* @__PURE__ */ new Map,modeles:e.modeles?xn(e.modeles):null,derniersCrees:/* @__PURE__ */ new Set}}function Cn(e,t){return{...e,derniersCrees:new Set(t)}}function wn(e,t){let n=e.tickets.get(t.id);if(t.archive_le)return n&&n.version>t.version?e:Tn(e,t.id,t.version);if(n&&n.version>=t.version)return e;let r=e.pierresTombales.get(t.id);if(r!==void 0&&r>=t.version)return e;let i=new Map(e.tickets);return i.set(t.id,t),{...e,tickets:i}}function Tn(e,t,n){let r=new Map(e.tickets);r.delete(t);let i=new Map(e.pierresTombales),a=Math.max(n,i.get(t)??0);i.delete(t),i.set(t,a);for(let e of i.keys()){if(i.size<=256)break;i.delete(e)}return{...e,tickets:r,pierresTombales:i,gains:En(e.gains,t)}}function En(e,t){let n=`${t}:`,r=null;for(let t of e.keys())t.startsWith(n)&&(r??=new Map(e),r.delete(t));return r??e}function R(e,t,n){let r=new Map(e);return n===null?r.delete(t):r.set(t,n),r}function Dn(e,t){switch(t.collection){case`ticket`:{if(t.action===`supprime`)return t.id?Tn(e,t.id,1/0):e;let n=t.objet;return n?t.action===`archive`?Tn(e,n.id,n.version):wn(e,n):e}case`membre`:case`groupe`:case`projet`:{let n=t.id??t.objet?.id;if(!n)return e;let r=t.action===`supprime`?null:t.objet;return t.collection===`membre`?{...e,membres:R(e.membres,n,r)}:t.collection===`groupe`?{...e,groupes:R(e.groupes,n,r)}:{...e,projets:R(e.projets,n,r)}}case`reglages`:return t.objet?{...e,reglages:t.objet}:e;case`recurrence`:return On(e,t);case`etoiles`:return An(e,t);case`modele`:return kn(e,t);default:return e}}function On(e,t){let n=t.objet,r=t.id??n?.id;if(!r)return e;if(t.action===`supprime`||!n)return e.recurrences.has(r)?{...e,recurrences:R(e.recurrences,r,null)}:e;let i=e.recurrences.get(r);return i&&i.version>=n.version?e:{...e,recurrences:R(e.recurrences,r,n)}}function kn(e,t){if(!e.modeles)return e;let n=t.objet,r=t.id??n?.id;if(!r)return e;if(t.action===`supprime`||!n)return e.modeles.has(r)?{...e,modeles:R(e.modeles,r,null)}:e;let i=e.modeles.get(r);return i&&i.version>=n.version?e:{...e,modeles:R(e.modeles,r,n)}}function An(e,t){let n=t.objet,r=t.id??n?.membre_id;if(!r)return e;let i=R(e.etoiles,r,t.action===`supprime`?null:n),a=(t.mouvements??[]).filter(e=>e.type===`gain`&&e.ticket_id!==null);if(!a.length)return{...e,etoiles:i};let o=new Map(e.gains);for(let e of a){let t=bn(e.ticket_id,e.membre);o.set(t,(o.get(t)??0)+1)}return{...e,etoiles:i,gains:o}}function jn(e,t){return t.reduce(Dn,e)}function Mn(e,t){return{...e,moi:t}}function Nn(e,t){return e.ordre===t.ordre?e.cree_le===t.cree_le?e.id<t.id?-1:+(e.id>t.id):e.cree_le<t.cree_le?-1:1:e.ordre-t.ordre}function z(e){return[...e].sort(Nn)}var Pn=/^person\.[a-z0-9_]+$/;function Fn(e){return Pn.test(e)}function In(e){return e?Object.entries(e).filter(([e])=>Pn.test(e)).map(([e,t])=>{let n=t?.attributes??{};return{entityId:e,nom:typeof n.friendly_name==`string`?n.friendly_name:e,utilisateurId:typeof n.user_id==`string`?n.user_id:null}}).sort((e,t)=>e.nom.localeCompare(t.nom,`fr`)):null}function Ln(e,t){let n=w.parametres.membres.raisons;return t.map(t=>{let r=null;return e&&t.id===e.utilisateur_id?r=null:t.raisons.includes(`inexistant`)?r=n.inexistant:t.ecran?r=n.ecran:t.actif?t.membre_id&&t.membre_id!==e?.id&&(r=n.lie):r=n.desactive,{id:t.id,nom:t.nom,raison:r}})}function Rn(e,t,n){if(!e?.utilisateurId)return null;let r=Ln(t,n).find(t=>t.id===e.utilisateurId);return r&&r.raison===null?r.id:null}function zn(e,t){return e.assignes.includes(t)||e.pris_par===t||e.cree_par===t}function Bn(e,t){for(let n of e.tickets.values())if(zn(n,t))return!0;return!1}function Vn(e,t){for(let n of e.tickets.values())if(n.groupe===t)return!0;return!1}function Hn(e,t){return z([...e.tickets.values()].filter(e=>e.statut!==`fait`&&e.assignes.includes(t)))}function Un(e,t){return z([...e.tickets.values()].filter(e=>e.statut!==`fait`&&e.groupe===t))}function Wn(e,t){if(!e)return null;for(let[n,r]of Object.entries(e))if(n.startsWith(`todo.`)&&r?.attributes?.projet_id===t)return n;return null}function Gn(e,t){let n=0;for(let r of e.tickets.values())r.projet===t&&r.statut!==`fait`&&(n+=1);return n}var Kn=[`#c2410c`,`#1d4ed8`,`#7e22ce`,`#be185d`,`#4f46e5`,`#b45309`,`#0891b2`,`#65a30d`];function qn(e,t){let n={};for(let r of Object.keys(t))JSON.stringify(t[r])!==JSON.stringify(e[r])&&(n[r]=t[r]);return n}function B(e,t){let n=T(e);if(n===3)return{champs:{},global:`${w.erreurs.connexionPerdue} : ${w.erreurs.actionPerdue}`};let r=Ye(e)??w.erreurs.inattendue,i={};if(n===`invalid_format`)for(let n of qe(e)){let e=n.replace(/\[\d+\]/g,``).split(`.`)[0];t.includes(e)&&(i[e]??=r)}return{champs:i,global:Object.keys(i).length?null:r}}function Jn(e){if(!e?.length)return x;let t=w.parametres,n=e.length-5;return y`<div class="liste-ouverts">
    <span>${t.ouvertsAReassigner}</span>
    <ul>
      ${e.slice(0,5).map(e=>y`<li>${e}</li>`)}
      ${n>0?y`<li class="mention">${t.etAutres(n)}</li>`:x}
    </ul>
  </div>`}function V(e,t){return t?y`<span class="erreur-champ" id=${e}>${t}</span>`:x}function Yn(e,t,n,r){return y`<div class="champ-fiche">
    <span id=${e} class="etiquette-champ">${w.parametres.membres.couleur}</span>
    <div class="palette" role="radiogroup" aria-labelledby=${e}>
      ${Kn.map(e=>y`<button
          type="button"
          role="radio"
          class="pastille-couleur"
          aria-checked=${e===t?`true`:`false`}
          aria-label=${e}
          style=${j({background:e})}
          @click=${()=>n(e)}
        ></button>`)}
      <input
        type="color"
        class="couleur-libre"
        aria-label=${w.parametres.membres.couleurLibre}
        .value=${t}
        @input=${e=>n(e.target.value)}
      />
    </div>
    ${V(`${e}-erreur`,r)}
  </div>`}var Xn=0;E(`kf-confirmation-inline`,class extends k{static properties={texte:{type:String},libelle:{type:String},danger:{type:Boolean},occupe:{type:Boolean}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;_id=`kf-confirmation-${++Xn}`;constructor(){super(),this.texte=``,this.libelle=``,this.danger=!1,this.occupe=!1}firstUpdated(){this.querySelector(`button.annuler`)?.focus()}_touche=e=>{e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),this.surAnnuler())};render(){return y`<div
      class="confirmation-inline"
      role="alertdialog"
      aria-labelledby=${this._id}
      @keydown=${this._touche}
    >
      <p id=${this._id}>${this.texte}</p>
      <div class="boutons">
        <button type="button" class="bouton annuler" @click=${()=>this.surAnnuler()}>
          ${w.actions.annuler}
        </button>
        <button
          type="button"
          class="bouton confirmer ${this.danger?`danger`:`primaire`}"
          ?disabled=${this.occupe}
          @click=${()=>this.surConfirmer()}
        >
          ${this.libelle}
        </button>
      </div>
    </div>`}});var Zn=[{emoji:`🧸`,libelle:`Jouets`},{emoji:`🪥`,libelle:`Dents`},{emoji:`🛏️`,libelle:`Lit`},{emoji:`🍽️`,libelle:`Table`},{emoji:`🧺`,libelle:`Linge`},{emoji:`🐱`,libelle:`Animal`},{emoji:`🐶`,libelle:`Chien`},{emoji:`📚`,libelle:`Devoirs`},{emoji:`🎒`,libelle:`Cartable`},{emoji:`🎹`,libelle:`Instrument`},{emoji:`🛒`,libelle:`Courses`},{emoji:`🧹`,libelle:`Ménage`},{emoji:`🧽`,libelle:`Vaisselle`},{emoji:`🗑️`,libelle:`Poubelles`},{emoji:`🚿`,libelle:`Douche`},{emoji:`🛁`,libelle:`Bain`},{emoji:`👕`,libelle:`Habits`},{emoji:`🌱`,libelle:`Plantes`},{emoji:`🍳`,libelle:`Cuisine`},{emoji:`🚗`,libelle:`Voiture`},{emoji:`⚽`,libelle:`Sport`},{emoji:`🎨`,libelle:`Dessin`},{emoji:`🔧`,libelle:`Bricolage`},{emoji:`📞`,libelle:`Appel`},{emoji:`🎁`,libelle:`Cadeau`},{emoji:`🏖️`,libelle:`Vacances`},{emoji:`💊`,libelle:`Médicament`},{emoji:`🦷`,libelle:`Dentiste`}],Qn=[[`broom`,`balai ménage nettoyer`],[`vacuum`,`aspirateur ménage`],[`spray-bottle`,`produit ménage nettoyer vitres`],[`washing-machine`,`machine à laver lessive linge`],[`tumble-dryer`,`sèche-linge linge`],[`hanger`,`cintre habits ranger`],[`tshirt-crew`,`tee-shirt habits vêtements`],[`shoe-sneaker`,`chaussures baskets`],[`iron`,`repassage fer linge`],[`dishwasher`,`lave-vaisselle vaisselle`],[`silverware-fork-knife`,`couverts table repas`],[`silverware-clean`,`vaisselle propre`],[`pot-steam`,`cuisine casserole repas`],[`chef-hat`,`cuisine cuisiner`],[`food-apple`,`pomme fruit goûter`],[`food`,`repas manger`],[`bread-slice`,`pain boulangerie petit-déjeuner`],[`cup`,`tasse boire`],[`coffee`,`café`],[`fridge`,`frigo réfrigérateur courses`],[`cart`,`courses chariot magasin`],[`basket`,`panier courses`],[`shopping`,`achats sac courses`],[`store`,`magasin commerce`],[`trash-can`,`poubelle déchets`],[`recycle`,`recyclage tri poubelle jaune`],[`delete-empty`,`vider poubelle`],[`bed`,`lit chambre dormir`],[`bed-king`,`grand lit chambre`],[`sleep`,`dormir sieste`],[`toothbrush`,`brosse à dents dents`],[`toothbrush-electric`,`brosse électrique dents`],[`tooth`,`dent dentiste`],[`shower`,`douche se laver`],[`bathtub`,`bain baignoire`],[`hand-wash`,`lavage des mains`],[`toilet`,`toilettes wc pot`],[`hair-dryer`,`sèche-cheveux coiffure`],[`content-cut`,`ciseaux coiffeur couper`],[`pill`,`médicament pilule santé`],[`medical-bag`,`trousse santé médecin`],[`hospital-box`,`médecin santé`],[`stethoscope`,`médecin docteur`],[`bandage`,`pansement bobo`],[`thermometer`,`thermomètre fièvre`],[`book-open-variant`,`livre lecture lire`],[`book-education`,`manuel école devoirs`],[`bookshelf`,`bibliothèque livres`],[`library`,`médiathèque bibliothèque`],[`school`,`école classe`],[`bag-personal`,`cartable sac à dos`],[`pencil`,`crayon écrire`],[`lead-pencil`,`crayon dessin`],[`notebook`,`cahier devoirs`],[`calculator`,`calcul maths`],[`abacus`,`boulier compter`],[`alphabetical`,`alphabet lettres lecture`],[`translate`,`langue anglais traduction`],[`flask`,`sciences expérience`],[`earth`,`terre géographie planète`],[`palette`,`peinture dessin couleurs`],[`brush`,`pinceau peinture`],[`draw`,`dessin dessiner`],[`scissors-cutting`,`découpage bricolage ciseaux`],[`piano`,`piano instrument musique`],[`guitar-acoustic`,`guitare instrument musique`],[`violin`,`violon instrument musique`],[`music`,`musique chanson`],[`microphone`,`chant micro`],[`headphones`,`casque écouter`],[`soccer`,`football foot ballon sport`],[`basketball`,`basket ballon sport`],[`tennis`,`tennis raquette sport`],[`swim`,`natation piscine nager`],[`bike`,`vélo bicyclette`],[`run`,`course courir sport`],[`dance-ballroom`,`danse`],[`karate`,`judo karaté sport`],[`horse`,`cheval équitation poney`],[`skateboard`,`skate planche`],[`gamepad-variant`,`jeux vidéo console manette`],[`puzzle`,`puzzle jeu`],[`cards-playing`,`cartes jeu de société`],[`dice-5`,`dé jeu de société`],[`chess-knight`,`échecs jeu`],[`toy-brick`,`lego briques jouets`],[`teddy-bear`,`nounours peluche jouets doudou`],[`kite`,`cerf-volant jouer`],[`television`,`télé film dessin animé`],[`movie`,`film cinéma`],[`popcorn`,`popcorn cinéma`],[`cat`,`chat animal`],[`dog`,`chien animal promener`],[`dog-side`,`chien promenade`],[`fish`,`poisson aquarium`],[`rabbit`,`lapin animal`],[`bird`,`oiseau animal`],[`paw`,`patte animal nourrir`],[`bone`,`os chien`],[`sprout`,`pousse plante jardin`],[`flower`,`fleur jardin`],[`watering-can`,`arrosoir arroser plantes`],[`tree`,`arbre jardin`],[`leaf`,`feuille ramasser jardin`],[`grass`,`herbe gazon pelouse`],[`mower`,`tondeuse tondre pelouse`],[`shovel`,`pelle jardin`],[`hammer`,`marteau bricolage`],[`hammer-wrench`,`outils bricolage réparer`],[`wrench`,`clé réparer bricolage`],[`screwdriver`,`tournevis bricolage`],[`saw-blade`,`scie bricolage`],[`format-paint`,`peindre peinture murs`],[`lightbulb`,`ampoule lumière`],[`power-plug`,`prise électricité`],[`water`,`eau`],[`water-pump`,`plomberie fuite`],[`pipe-wrench`,`plombier plomberie`],[`home`,`maison`],[`home-variant`,`maison logis`],[`sofa`,`canapé salon`],[`door`,`porte`],[`window-closed`,`fenêtre vitres`],[`garage`,`garage`],[`key`,`clé clés`],[`car`,`voiture`],[`car-wash`,`laver la voiture`],[`gas-station`,`essence plein carburant`],[`bus`,`bus transport`],[`train`,`train voyage`],[`airplane`,`avion voyage vacances`],[`bag-suitcase`,`valise bagages voyage`],[`beach`,`plage vacances mer`],[`tent`,`camping tente`],[`map`,`carte voyage`],[`passport`,`passeport papiers`],[`calendar`,`calendrier date`],[`calendar-check`,`rendez-vous agenda`],[`clock-outline`,`heure horloge`],[`alarm`,`réveil alarme`],[`bell`,`cloche rappel`],[`phone`,`téléphone appeler appel`],[`email`,`courriel mail lettre`],[`mailbox`,`boîte aux lettres courrier`],[`file-document`,`papiers document administratif`],[`cash`,`argent payer`],[`piggy-bank`,`tirelire économies`],[`credit-card`,`carte bancaire payer`],[`gift`,`cadeau anniversaire`],[`cake-variant`,`gâteau anniversaire`],[`party-popper`,`fête`],[`balloon`,`ballon fête`],[`heart`,`cœur amour`],[`star`,`étoile`],[`emoticon-happy`,`content sourire`],[`hand-heart`,`aider coup de main`],[`account-group`,`famille groupe`],[`baby-face`,`bébé`],[`baby-carriage`,`poussette bébé`],[`human-male-child`,`enfant`],[`weight-lifter`,`sport musculation`],[`meditation`,`calme yoga`],[`church`,`église`],[`hospital-building`,`hôpital`],[`laptop`,`ordinateur`],[`cellphone`,`portable smartphone`],[`printer`,`imprimante imprimer`],[`camera`,`photo appareil`],[`umbrella`,`parapluie pluie`],[`weather-sunny`,`soleil beau temps`],[`snowflake`,`neige hiver`],[`pine-tree`,`sapin noël`],[`candle`,`bougie`]].map(([e,t])=>({nom:`mdi:${e}`,mots:t}));function $n(e){return e.normalize(`NFD`).replace(/\p{M}/gu,``).toLowerCase().trim()}function er(e,t=48){let n=$n(e).split(/\s+/).filter(Boolean);return Qn.filter(e=>{let t=$n(`${e.nom} ${e.mots}`);return n.every(e=>t.includes(e))}).slice(0,t)}E(`kf-recherche-icone`,class extends k{static properties={valeur:{type:String},_recherche:{state:!0}};surChoisir=()=>void 0;constructor(){super(),this.valeur=``,this._recherche=``}_picker(){return customElements.get(`ha-icon-picker`)?y`<div class="picker-ha">
      <ha-icon-picker
        .value=${this.valeur.startsWith(`mdi:`)?this.valeur:``}
        .label=${w.icones.picker}
        @value-changed=${e=>{let t=e.detail?.value??``;cn(t)&&this.surChoisir(t)}}
      ></ha-icon-picker>
    </div>`:x}render(){let e=this._recherche.trim(),t=er(e),n=cn(e)&&!t.some(t=>t.nom===e);return y`<div class="recherche-icone">
      ${this._picker()}
      <input
        type="search"
        class="champ"
        aria-label=${w.icones.titre}
        placeholder=${w.icones.recherche}
        .value=${this._recherche}
        @input=${e=>this._recherche=e.target.value}
      />
      <div class="grille-icones" role="listbox" aria-label=${w.icones.titre}>
        ${n?y`<button
              type="button"
              role="option"
              class="icone-choix manuel"
              aria-selected="false"
              @click=${()=>this.surChoisir(e)}
            >
              ${w.icones.utiliser(e)}
            </button>`:x}
        ${t.map(e=>y`<button
            type="button"
            role="option"
            class="icone-choix"
            data-icone=${e.nom}
            aria-selected=${e.nom===this.valeur?`true`:`false`}
            title=${e.mots}
            @click=${()=>this.surChoisir(e.nom)}
          >
            <kf-icone .icone=${e.nom}></kf-icone><span class="nom-icone">${e.nom.slice(4)}</span>
          </button>`)}
        ${!t.length&&!n?y`<span class="mention">${w.icones.aucune}</span>`:x}
      </div>
    </div>`}});var tr=y`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M20 20l-4.8-4.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"></path>
</svg>`,nr=0;E(`kf-selecteur-picto`,class extends k{static properties={valeur:{attribute:!1},origine:{attribute:!1},desactive:{type:Boolean},ouvert:{type:Boolean},erreur:{type:String}};surChoisir=()=>void 0;_id=`kf-picto-${++nr}`;constructor(){super(),this.valeur=null,this.origine=null,this.desactive=!1,this.ouvert=!1,this.erreur=``}_choisir(e){this.surChoisir(e)}render(){let e=this.valeur,t=e?.startsWith(`mdi:`)?e:null,n=e=>!!e&&!e.startsWith(`mdi:`)&&!Zn.some(t=>t.emoji===e),r=n(e)?e:n(this.origine)?this.origine:null;return y`<div class="selecteur-picto">
      <span id=${this._id} class="etiquette-champ"
        >${w.fiche.picto} <span class="aide">· ${w.fiche.pictoAide}</span></span
      >
      <div
        class="grille-pictos"
        role="radiogroup"
        aria-labelledby=${this._id}
        aria-invalid=${this.erreur?`true`:`false`}
        aria-describedby=${this.erreur?`${this._id}-erreur`:x}
      >
        ${Zn.map(t=>y`<button
            type="button"
            role="radio"
            class="picto-choix"
            aria-checked=${e===t.emoji?`true`:`false`}
            aria-label=${t.libelle}
            title=${t.libelle}
            ?disabled=${this.desactive}
            @click=${()=>this._choisir(t.emoji)}
          >
            ${t.emoji}
          </button>`)}
        ${r?y`<button
              type="button"
              role="radio"
              class="picto-choix actuel"
              aria-checked=${e===r?`true`:`false`}
              aria-label=${w.fiche.pictoActuel(r)}
              title=${w.fiche.pictoActuel(r)}
              ?disabled=${this.desactive}
              @click=${()=>this._choisir(r)}
            >
              ${r}
            </button>`:x}
        ${t?y`<button
              type="button"
              role="radio"
              class="picto-choix mdi"
              aria-checked="true"
              aria-label=${t}
              title=${t}
              ?disabled=${this.desactive}
            >
              <kf-icone .icone=${t} .repli=${t.slice(4)}></kf-icone>
            </button>`:x}
        <button
          type="button"
          class="bouton petit chercher"
          aria-expanded=${this.ouvert?`true`:`false`}
          ?disabled=${this.desactive}
          @click=${()=>this.ouvert=!this.ouvert}
        >
          ${tr}${w.fiche.chercherIcone}
        </button>
        <button
          type="button"
          role="radio"
          class="bouton petit aucun"
          aria-checked=${e===null?`true`:`false`}
          ?disabled=${this.desactive}
          @click=${()=>this._choisir(null)}
        >
          ${w.fiche.aucun}
        </button>
      </div>
      ${this.erreur?y`<span class="erreur-champ" id="${this._id}-erreur">${this.erreur}</span>`:x}
      ${this.ouvert?y`<kf-recherche-icone
            .valeur=${t??``}
            .surChoisir=${e=>{this.ouvert=!1,this._choisir(e)}}
          ></kf-recherche-icone>`:x}
    </div>`}});function rr(e){return{nom:`titre`,"contenu.titre":`titre`,"contenu.picto":`picto`,pour:`pour`,membres:`membres`,"contenu.groupe":`groupe`,echeance:`echeance`,"echeance.type":`echeance`,"echeance.jours":`jours`,"contenu.heure":`heure`,"contenu.projet":`projet`,"contenu.priorite":`priorite`,"contenu.nature":`nature`,"contenu.description":`description`}[e.replace(/\[\d+\]/g,``)]??null}var ir=[`chacun`,`ensemble`,`groupe`],ar=[`aujourd_hui`,`demain`,`dans_n_jours`,`aucune`],or=[`normale`,`haute`,`basse`],sr=[`obligatoire`,`coup_de_main`];E(`kf-fiche-modele`,class extends k{static properties={ctx:{attribute:!1},modele:{attribute:!1},initial:{attribute:!1},etats:{attribute:!1},dialogue:{type:Boolean},_b:{state:!0},_erreurs:{state:!0},_global:{state:!0},_envoi:{state:!0},_confirmation:{state:!0},_conflit:{state:!0}};appel=()=>Promise.resolve();surEnregistre=()=>void 0;surSupprime=()=>void 0;surFermer=()=>void 0;surRecharger=()=>void 0;constructor(){super(),this.modele=null,this.etats=null,this.dialogue=!1,this._erreurs={},this._global=null,this._envoi=!1,this._confirmation=!1,this._conflit=!1}willUpdate(e){e.has(`initial`)&&(this._b=JSON.parse(JSON.stringify(this.initial)),this._erreurs={},this._global=null,this._conflit=!1,this._confirmation=!1)}modifiee(){if(!this._b)return!1;let e=this.ctx.etat;return JSON.stringify(Rt(this._b,e))!==JSON.stringify(Rt(this.initial,e))}_maj(e){this._b={...this._b,...e}}_majContenu(e){this._b={...this._b,contenu:{...this._b.contenu,...e}}}_erreur(e){return V(`kf-modele-erreur-${e}`,this._erreurs[e])}_verifier(){let e=w.modeles.fiche,t={};if(this._b.contenu.titre.trim()||(t.titre=e.titreObligatoire),this._b.pour===`groupe`&&!this._b.contenu.groupe&&(t.groupe=e.groupeObligatoire),this._b.pour!==`groupe`&&!this._b.membres.length&&(t.membres=e.membresObligatoires),this._erreurs=t,Object.keys(t).length){let e=Object.keys(t)[0];return this.updateComplete.then(()=>this.querySelector(`[data-champ="${e}"]`)?.focus()),!1}return!0}_refus(e){let t=T(e);if(t===`version_conflict`){this._conflit=!0;return}if(t===3){this._global=`${w.erreurs.connexionPerdue} : ${w.erreurs.actionPerdue}`;return}let n=Ye(e)??w.erreurs.inattendue,r={};for(let t of qe(e)){let e=rr(t);e&&(r[e]??=n)}this._erreurs=r,this._global=Object.keys(r).length?null:n}async _enregistrer(e){if(e?.preventDefault(),this._envoi||!this._verifier())return;let t=this.ctx.etat,n=Rt(this._b,t);this._envoi=!0,this._global=null;try{let e;if(this.modele){let t=Bt(this.modele,n);if(!Object.keys(t).length){this.surEnregistre(this.modele);return}e=await this.appel(`modele/modifier`,{modele_id:this.modele.id,version:this.modele.version,...t})}else e=await this.appel(`modele/creer`,{...n});e?.modele&&this.surEnregistre(e.modele)}catch(e){this._refus(e)}finally{this._envoi=!1}}async _archiver(){let e=this.modele;if(e&&!this._envoi){this._envoi=!0;try{let t=await this.appel(`modele/archiver`,{modele_id:e.id,version:e.version,archive:!e.archive});t?.modele&&this.surEnregistre(t.modele)}catch(e){this._refus(e)}finally{this._envoi=!1}}}async _supprimer(){let e=this.modele;if(e&&!this._envoi){this._envoi=!0;try{await this.appel(`modele/supprimer`,{modele_id:e.id,version:e.version}),this._confirmation=!1,this.surSupprime()}catch(e){this._confirmation=!1,this._refus(e)}finally{this._envoi=!1}}}_segments(e,t,n,r,i,a,o){return y`<div class="champ-fiche">
      <span id=${e} class="etiquette-champ">${t}</span>
      <div class="segment-fiche segments-modele" role="radiogroup" aria-labelledby=${e}>
        ${n.map((e,t)=>y`<button
            type="button"
            role="radio"
            data-valeur=${e}
            data-champ=${t===0?o:x}
            aria-checked=${e===r?`true`:`false`}
            ?disabled=${this._envoi}
            @click=${()=>a(e)}
          >
            ${i(e)}
          </button>`)}
      </div>
      ${this._erreur(o)}
    </div>`}_qui(){let{etat:e}=this.ctx,t=this._b,n=w.modeles.fiche;if(t.pour===`groupe`){let r=[...e.groupes.values()].filter(e=>!e.archive||e.id===t.contenu.groupe);return y`<div class="champ-fiche">
        <label for="kf-modele-groupe">${n.groupe}</label>
        <select
          id="kf-modele-groupe"
          class="champ"
          data-champ="groupe"
          .value=${I(t.contenu.groupe??``)}
          @change=${e=>this._majContenu({groupe:e.target.value||null})}
        >
          <option value="" ?selected=${!t.contenu.groupe}></option>
          ${r.map(e=>y`<option value=${e.id} ?selected=${e.id===t.contenu.groupe}>
              ${e.archive?w.archives.mention(e.nom):e.nom}
            </option>`)}
        </select>
        ${this._erreur(`groupe`)}
      </div>`}let r=[...e.membres.values()].filter(e=>!e.archive||t.membres.includes(e.id));return y`<div class="champ-fiche">
      <span id="kf-modele-membres" class="etiquette-champ">${n.membres}</span>
      <div class="groupe-puces" role="group" aria-labelledby="kf-modele-membres">
        ${r.map((n,r)=>{let i=t.membres.includes(n.id);return y`<button
            type="button"
            class="puce membre"
            data-membre=${n.id}
            data-champ=${r===0?`membres`:x}
            aria-pressed=${i?`true`:`false`}
            @click=${()=>this._maj({membres:i?this._b.membres.filter(e=>e!==n.id):[...e.membres.keys()].filter(e=>e===n.id||this._b.membres.includes(e))})}
          >
            <kf-avatar .membre=${n} .taille=${24}></kf-avatar>${n.archive?w.modeles.archive(n.prenom):n.prenom}
          </button>`})}
      </div>
      ${this._erreur(`membres`)}
    </div>`}_dansHA(){let e=w.modeles.fiche,t=this.modele,n;if(!t)n=e.boutonApres;else if(t.archive)n=e.boutonArchive;else{let r=Ht(t.id,this.etats);if(!r)n=e.boutonApres;else{let[i,a,o]=e.boutonHA(r,t.nom);n=y`${i}<code class="entite-bouton">${a}</code>${o}`}}return y`<div class="encadre-ha">
      <strong>${e.dansHA}</strong>
      <p>${n}</p>
    </div>`}_actions(){let e=w.modeles.fiche,t=this.modele,n=this._envoi||!this.ctx.actif;return this._confirmation&&t?y`<div class="actions-modele">
        <kf-confirmation-inline
          .texte=${e.confirmerSupprimer(t.nom)}
          .libelle=${e.boutonSupprimer}
          .danger=${!0}
          .occupe=${this._envoi}
          .surConfirmer=${()=>void this._supprimer()}
          .surAnnuler=${()=>this._confirmation=!1}
        ></kf-confirmation-inline>
      </div>`:y`<div class="actions-modele">
      <button type="submit" class="bouton primaire enregistrer-modele" ?disabled=${n}>
        ${this._envoi?e.envoi:e.enregistrer}
      </button>
      ${t?y`<button type="button" class="bouton archiver-modele" ?disabled=${n} @click=${()=>void this._archiver()}>
            ${t.archive?e.desarchiver:e.archiver}
          </button>`:x}
      ${this.dialogue?y`<button type="button" class="bouton fermer-modele" @click=${()=>this.surFermer()}>${e.fermer}</button>`:x}
      <span class="espace"></span>
      ${t?y`<button
            type="button"
            class="bouton supprimer-modele"
            ?disabled=${n}
            @click=${()=>this._confirmation=!0}
          >
            ${e.supprimer}
          </button>`:x}
    </div>`}_formulaire(){let{etat:e}=this.ctx,t=this._b,n=w.modeles.fiche,r=[...e.projets.values()].filter(e=>!e.archive||e.id===t.contenu.projet),i=t.echeance.type===`aucune`;return y`<form class="fiche-modele-form" novalidate @submit=${e=>void this._enregistrer(e)}>
      <h2 id="kf-fiche-modele-titre" tabindex="-1">${this.modele?n.modifier(this.modele.nom):n.nouveau}</h2>
      ${this._conflit?y`<div class="bandeau alerte conflit-modele" role="alert">
            ${n.conflit}
            <button type="button" class="bouton petit" @click=${()=>this.surRecharger()}>${n.recharger}</button>
          </div>`:x}
      ${this._global?y`<div class="bandeau erreur" role="alert">${this._global}</div>`:x}
      <div class="ligne-titre-modele">
        <div class="champ-fiche champ-picto">
          <kf-selecteur-picto
            .valeur=${t.contenu.picto}
            .origine=${this.modele?.contenu.picto??null}
            .erreur=${this._erreurs.picto??``}
            .surChoisir=${e=>this._majContenu({picto:e})}
          ></kf-selecteur-picto>
        </div>
        <div class="champ-fiche large">
          <label for="kf-modele-titre">${n.titre}</label>
          <input
            id="kf-modele-titre"
            class="champ"
            data-champ="titre"
            maxlength=${60}
            required
            aria-invalid=${this._erreurs.titre?`true`:`false`}
            .value=${I(t.contenu.titre)}
            @input=${e=>this._majContenu({titre:e.target.value})}
          />
          ${this.modele&&this.modele.nom!==this.modele.contenu.titre?y`<span class="mention">${n.nomDifferent(this.modele.nom)}</span>`:x}
          ${this._erreur(`titre`)}
        </div>
      </div>
      ${this._segments(`kf-modele-pour`,n.pourQui,ir,t.pour,e=>y`<span class="libelle-segment">${n.pour[e].libelle}</span><span class="aide-segment">${n.pour[e].aide}</span>`,e=>this._maj({pour:e}),`pour`)}
      ${this._qui()}
      <div class="grille-modele">
        <div class="champ-fiche">
          <label for="kf-modele-echeance">${n.echeance}</label>
          <select
            id="kf-modele-echeance"
            class="champ"
            data-champ="echeance"
            .value=${I(t.echeance.type)}
            @change=${e=>this._maj({echeance:Vt(e.target.value,this._b.echeance)})}
          >
            ${ar.map(e=>y`<option value=${e} ?selected=${e===t.echeance.type}>${n.echeances[e]}</option>`)}
          </select>
          ${this._erreur(`echeance`)}
          ${t.echeance.type===`dans_n_jours`?y`<label for="kf-modele-jours" class="sous-champ">${n.jours}</label>
                <input
                  id="kf-modele-jours"
                  class="champ"
                  data-champ="jours"
                  type="number"
                  min="1"
                  max=${365}
                  .value=${I(String(t.echeance.jours??1))}
                  @input=${e=>{let t=Number.parseInt(e.target.value,10);this._maj({echeance:{type:`dans_n_jours`,jours:Number.isNaN(t)?null:t}})}}
                />
                ${this._erreur(`jours`)}`:x}
        </div>
        <div class="champ-fiche">
          <label for="kf-modele-heure">${n.heure}</label>
          <input
            id="kf-modele-heure"
            class="champ"
            data-champ="heure"
            type="time"
            ?disabled=${i}
            .value=${I(i?``:t.contenu.heure??``)}
            @input=${e=>this._majContenu({heure:e.target.value||null})}
          />
          ${this._erreur(`heure`)}
        </div>
        <div class="champ-fiche">
          <label for="kf-modele-projet">${n.projet}</label>
          <select
            id="kf-modele-projet"
            class="champ"
            data-champ="projet"
            .value=${I(t.contenu.projet)}
            @change=${t=>{let n=t.target.value,r=this.modele?this._b.contenu.nature:e.projets.get(n)?.nature_par_defaut??null;this._majContenu({projet:n,nature:r})}}
          >
            ${r.map(e=>y`<option value=${e.id} ?selected=${e.id===t.contenu.projet}>
                ${e.archive?w.archives.mention(e.nom):e.nom}
              </option>`)}
          </select>
          ${this._erreur(`projet`)}
        </div>
        <div class="champ-fiche">
          <label for="kf-modele-priorite">${n.priorite}</label>
          <select
            id="kf-modele-priorite"
            class="champ"
            data-champ="priorite"
            .value=${I(t.contenu.priorite)}
            @change=${e=>this._majContenu({priorite:e.target.value})}
          >
            ${or.map(e=>y`<option value=${e} ?selected=${e===t.contenu.priorite}>${n.priorites[e]}</option>`)}
          </select>
        </div>
      </div>
      ${this._segments(`kf-modele-nature`,n.nature,sr,t.contenu.nature??`coup_de_main`,e=>n.natures[e],e=>this._majContenu({nature:e}),`nature`)}
      <div class="champ-fiche">
        <label for="kf-modele-description">${n.description}</label>
        <textarea
          id="kf-modele-description"
          class="champ"
          data-champ="description"
          rows="3"
          .value=${I(t.contenu.description)}
          @input=${e=>this._majContenu({description:e.target.value})}
        ></textarea>
        ${this._erreur(`description`)}
      </div>
      ${t.contenu.etiquettes.length?y`<div class="etiquettes-modele">
            <span>${n.etiquettes}</span>
            ${t.contenu.etiquettes.map(e=>y`<span class="etiquette"
                >${e}<button
                  type="button"
                  class="retirer-etiquette"
                  aria-label=${n.retirerEtiquette(e)}
                  @click=${()=>this._majContenu({etiquettes:this._b.contenu.etiquettes.filter(t=>t!==e)})}
                >
                  ×
                </button></span
              >`)}
          </div>`:x}
      <div class="encadre-clair" role="note" aria-labelledby="kf-modele-clair">
        <strong id="kf-modele-clair">${n.enClair}</strong>
        <p class="resume-clair">${Tt(t,e)}</p>
      </div>
      ${this._dansHA()} ${this._actions()}
      <p class="mention note-modele">${n.note}</p>
    </form>`}render(){return this._b?this.dialogue?y`<dialog
      class="fiche-modele dialogue-fiche-modele"
      aria-labelledby="kf-fiche-modele-titre"
      @cancel=${e=>{e.preventDefault(),this.surFermer()}}
      @click=${e=>yn(e)&&this.surFermer()}
    >
      ${this._formulaire()}
    </dialog>`:y`<section class="fiche-modele carte-param" aria-labelledby="kf-fiche-modele-titre">
        ${this._formulaire()}
      </section>`:x}firstUpdated(){this.dialogue&&(L(this.querySelector(`dialog`)),this.querySelector(`#kf-fiche-modele-titre`)?.focus())}});var H=[`idee`,`a_faire`,`en_cours`,`en_attente`,`fait`],cr=[`assignation`,`fait_enfant`,`idee`,`relance`];function lr(e,t){return e.profil===`ecran`?t?{profil:`enfant`,membreId:t,ecranPartage:!0}:{profil:`ecran`,membreId:null,ecranPartage:!1}:{profil:e.profil,membreId:e.membre_id,ecranPartage:!1}}function ur(e){return e.profil===`lecteur`||e.profil===`ecran`}var dr=[`a_faire`,`en_cours`,`en_attente`,`fait`];function fr(e,t,n){return e.profil===`parent`?!0:e.profil!==`enfant`||!e.membreId?!1:t.assignes.includes(e.membreId)&&dr.includes(t.statut)&&dr.includes(n)}function pr(e,t){let n=0;for(let r of e.tickets.values())r.statut===`en_cours`&&r.assignes.includes(t)&&(n+=1);return n}function mr(e,t){return e.profil!==`enfant`||!e.membreId||!t.reglages.limite_en_cours_active?!1:pr(t,e.membreId)>=t.reglages.limite_en_cours}function hr(e,t,n,r){return n!==`en_cours`||t.statut===`en_cours`?!1:mr(e,r)}var gr=[`a_faire`,`en_cours`,`en_attente`];function _r(e,t,n){if(e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId||!t.groupe||t.assignes.length>0||!gr.includes(t.statut))return!1;let r=n.groupes.get(t.groupe);return!(!r||r.archive||!r.membres.includes(e.membreId)||t.statut===`en_cours`&&mr(e,n))}function vr(e,t){return e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId?!1:t.groupe!==null&&t.pris_par===e.membreId&&t.assignes.length===1&&t.assignes[0]===e.membreId&&t.statut===`a_faire`}function yr(e,t){return e.profil===`parent`&&t.statut===`idee`}var br=yr;function xr(e,t,n,r){return r.filter(r=>r!==t.statut&&fr(e,t,r)&&!hr(e,t,r,n))}function Sr(e){return e.profil===`parent`}function Cr(e){return e.profil===`parent`?`complet`:e.profil===`enfant`&&e.membreId?`simplifie`:null}function wr(e,t,n){let r=Cr(e);return r===`complet`?[...n]:r===`simplifie`?n.filter(e=>e===`idee`&&t.reglages.boite_a_idees||e===`a_faire`&&t.reglages.enfants_creent_directement):[]}function Tr(e,t){return e.profil===`parent`||e.profil===`enfant`&&e.membreId!==null&&t.boite_a_idees}function Er(e,t){return e.profil===`enfant`&&e.membreId!==null&&t.boite_a_idees&&t.etoiles_actives!==!1}function Dr(e){return e.administration&&e.profil===`parent`}function U(){return{type:`globale`,projets:null,membres:null,groupe:null,regroupement:`aucun`,recherche:``}}function Or(e){return{type:`projet`,projets:e?[e]:null,membres:null,groupe:null,regroupement:`personne`,recherche:``}}function kr(e){return{type:`personne`,projets:null,membres:[e],groupe:null,regroupement:`personne`,recherche:``}}function Ar(e){return{type:`personne`,projets:null,membres:null,groupe:e,regroupement:`personne`,recherche:``}}function jr(e,t){return e.type===`personne`&&e.groupe===null&&t.membreId!==null&&e.membres?.length===1&&e.membres[0]===t.membreId}function Mr(e){return e.groupes.get(`enfants`)??[...e.groupes.values()].find(e=>e.regle_auto===`enfant`)??null}function Nr(e,t){return e.profil===`ecran`?{vue:Ar(Mr(t)?.id??null),bandeau:null}:(e.profil===`parent`||e.profil===`enfant`)&&e.membre_id?{vue:kr(e.membre_id),bandeau:null}:e.profil===`parent`?{vue:U(),bandeau:`sans_membre`}:{vue:U(),bandeau:`lecture`}}function Pr(e,t){let{archiver_fait:n,archiver_fait_apres_jours:r}=e.reglages;return[...e.tickets.values()].filter(e=>!pt(e,t,n,r))}function Fr(e){return e.normalize(`NFD`).replace(/[̀-ͯ]/g,``).toLowerCase().trim()}function Ir(e,t,n){return!!(e.assignes.some(e=>t.has(e))||e.assignes.length===0&&(e.groupe&&n.groupes.get(e.groupe)?.membres.some(e=>t.has(e))||e.statut===`idee`&&e.cree_par&&t.has(e.cree_par)))}function Lr(e,t){return e.groupe?[...t.groupes.get(e.groupe)?.membres??[]]:e.membres}function Rr(e,t,n){let r=Pr(e,n);if(t.projets){let e=new Set(t.projets);r=r.filter(t=>e.has(t.projet))}let i=Lr(t,e);if(i){let n=new Set(i);r=r.filter(r=>Ir(r,n,e)||t.groupe!==null&&r.groupe===t.groupe)}let a=t.type===`globale`?Fr(t.recherche):``;return a&&(r=r.filter(e=>Fr([e.titre,...e.etiquettes].join(` `)).includes(a))),r}function zr(e){let t=Object.fromEntries(H.map(e=>[e,[]]));for(let n of z(e))t[n.statut].push(n);return t}function Br(e,t){let n=[],r=/* @__PURE__ */ new Set;for(let i of t.projets.values()){let t=e.filter(e=>e.projet===i.id);t.forEach(e=>r.add(e.id)),t.length!==0&&n.push({cle:`projet:${i.id}`,type:`projet`,titre:i.nom,projet:i,archive:i.archive,tickets:z(t)})}let i=e.filter(e=>!r.has(e.id));return i.length&&n.push({cle:`projet:?`,type:`sans`,titre:w.carte.projetInconnu,tickets:z(i)}),n}function Vr(e,t){return e.filter(e=>e.assignes.includes(t)||e.statut===`idee`&&e.assignes.length===0&&e.cree_par===t)}function Hr(e,t,n){let r=n.membres?new Set(n.membres):null,i=[],a=/* @__PURE__ */ new Set;for(let o of t.membres.values()){if(r&&!r.has(o.id))continue;let t=Vr(e,o.id);t.forEach(e=>a.add(e.id)),(t.length!==0||n.garderVides&&!o.archive)&&i.push({cle:`membre:${o.id}`,type:`membre`,titre:o.archive?w.archives.mention(o.prenom):o.prenom,membre:o,tickets:z(t)})}if(!n.complets)return i;let o=/* @__PURE__ */ new Map;for(let t of e)a.has(t.id)||t.assignes.length>0||!t.groupe||t.statut===`idee`||(o.set(t.groupe,[...o.get(t.groupe)??[],t]),a.add(t.id));let s=[...[...t.groupes.keys()].filter(e=>o.has(e)),...[...o.keys()].filter(e=>!t.groupes.has(e))];for(let e of s){let n=t.groupes.get(e),r=n?.nom??e;i.push({cle:`groupe:${e}`,type:`groupe`,titre:w.personne.aPrendreCouloir(r),groupe:n,tickets:z(o.get(e)??[])})}let c=e.filter(e=>!a.has(e.id));return c.length&&i.push({cle:`sans`,type:`sans`,titre:w.personne.sansResponsable,tickets:z(c)}),i}function Ur(e,t){return z(e.filter(e=>e.groupe===t&&e.assignes.length===0&&e.statut!==`idee`&&e.statut!==`fait`))}function Wr(e,t,n){let r=new Set(Lr(t,e)??[...e.membres.keys()]),i=[];for(let a of ei(e)){if(!(t.groupe===a.id||a.membres.some(e=>r.has(e))))continue;let e=Ur(n,a.id);e.length&&i.push({groupe:a,tickets:e})}return i}function Gr(e,t){let n=e.membres.get(t);if(!n||n.role!==`enfant`||!e.reglages.limite_en_cours_active)return null;let r=pr(e,t),i=e.reglages.limite_en_cours;return{n:r,limite:i,atteint:r>=i}}var Kr=[`en_cours`,`a_faire`,`en_attente`];function qr(e,t,n=H){let r=e.filter(e=>e.assignes.includes(t));return Kr.filter(e=>n.includes(e)).map(e=>w.personne.resumePartie[e](r.filter(t=>t.statut===e).length)).join(` · `)}function Jr(e,t,n=e.tickets.values()){let r=0;for(let e of n)(e.statut===`a_faire`||e.statut===`en_cours`)&&e.assignes.includes(t)&&(r+=1);return r}function Yr(e){let t=e.filter(e=>e.statut!==`idee`);return{total:t.length,idees:e.length-t.length,faits:t.filter(e=>e.statut===`fait`).length}}function Xr(e,t){return e.filter(e=>e.projet===t&&(e.statut===`a_faire`||e.statut===`en_cours`||e.statut===`en_attente`)).length}function Zr(e,t){return w.compteur(e,t.archiver_fait?w.faitsRecents(t.archiver_fait_apres_jours):w.faitsTous)}function Qr(e){return[...e.projets.values()].filter(e=>!e.archive)}function $r(e){return[...e.membres.values()].filter(e=>!e.archive)}function ei(e){return[...e.groupes.values()].filter(e=>!e.archive)}function ti(e){return ei(e).filter(e=>e.id!==`tout_le_monde`&&e.regle_auto!==`tous`)}var ni=`kanban-familial:mode-enfants`,ri=2e3;function ii(e){try{let t=e?.getItem(ni);return t===`allume`||t===`eteint`?t:`auto`}catch{return`auto`}}function ai(e,t){try{t===`auto`?e?.removeItem(ni):e?.setItem(ni,t)}catch{}}function oi(e,t){return e.length>0&&e.every(e=>t.membres.get(e)?.role===`enfant`)}function si(e,t,n,r){return e===`allume`?!0:e===`eteint`?!1:t.profil===`ecran`?!0:!n||n.type!==`personne`?!1:n.groupe?n.groupe===Mr(r)?.id||oi(r.groupes.get(n.groupe)?.membres??[],r):oi(n.membres??[],r)}function ci(e){return e?`eteint`:`allume`}function li(e,t){return e.profil===`parent`?`simple`:e.profil===`ecran`?t?`maintenu`:`simple`:null}function ui(e){return[...e.membres.values()].filter(e=>e.role===`enfant`&&!e.archive)}function di(e,t){let n=ui(e),r=t&&t.type===`personne`&&!t.groupe?t.membres??[]:[],i=n.filter(e=>r.includes(e.id));return i.length?i:n}function fi(e,t){let n=t?e.find(e=>e.id===t):void 0;return n?[n,...e.filter(e=>e!==n)]:[...e]}function pi(e,t){return z(e.filter(e=>e.assignes.includes(t)||e.assignes.length===0&&e.statut===`idee`&&e.cree_par===t))}function mi(e,t){if(!t)return null;let n=e.groupes.get(t);return!n||n.archive?null:n.membres.some(t=>{let n=e.membres.get(t);return n?.role===`enfant`&&!n.archive})?n:null}var hi=[`a_faire`,`en_cours`,`en_attente`];function gi(e,t){return z(t.filter(t=>t.assignes.length===0&&hi.includes(t.statut)&&mi(e,t.groupe)!==null))}function _i(e,t,n){let r=mi(n,t.groupe);if(!r||e.profil===`lecteur`)return[];let i=r.membres.map(e=>n.membres.get(e)).filter(e=>e!==void 0&&e.role===`enfant`&&!e.archive);return e.profil===`enfant`&&!e.ecranPartage?i.filter(t=>t.id===e.membreId):i}function vi(e,t,n,r){return e.profil!==`parent`&&!_r({profil:`enfant`,membreId:r,ecranPartage:e.ecranPartage},t,n)}function yi(e,t,n,r){if(e.profil!==`parent`&&e.membreId!==r)return null;let i,a;if(t.statut===`a_faire`)[i,a]=[`commencer`,`en_cours`];else if(t.statut===`en_cours`)[i,a]=[`finir`,`fait`];else if(t.statut===`en_attente`)[i,a]=[`reprendre`,`en_cours`];else return null;return fr(e,t,a)?{type:i,statut:a,bloquee:hr(e,t,a,n)}:null}function bi(e,t,n){return e.membreId===n&&vr(e,t)}function xi(e){return!e.some(e=>e.statut===`en_attente`)}var Si=`M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z`,Ci={idee:{d:`M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3`,plein:!1},a_faire:{d:`M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01`,plein:!1},en_cours:{d:`M8 5l11 7-11 7z`,plein:!0},en_attente:{d:`M9 5v14M15 5v14`,plein:!1},fait:{d:Si,plein:!0}};function wi(e,t=18){let n=Ci[e];return y`<svg width=${t} height=${t} viewBox="0 0 24 24" aria-hidden="true">
    ${De`<path d=${n.d} stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill=${n.plein?`currentColor`:`none`}></path>`}
  </svg>`}function W(e=22,t=!0){return y`<svg class="etoile-svg ${t?`pleine`:`manquante`}" width=${e} height=${e} viewBox="0 0 24 24" aria-hidden="true">
    ${De`<path d=${Si} stroke-width="1.6" stroke-linejoin="round"></path>`}
  </svg>`}function G(e,t,n=!1,r=2.2){return y`<svg width=${t} height=${t} viewBox="0 0 24 24" aria-hidden="true">
    ${De`<path d=${e} stroke="currentColor" stroke-width=${r} stroke-linecap="round" stroke-linejoin="round" fill=${n?`currentColor`:`none`}></path>`}
  </svg>`}var Ti=(e=20)=>G(`M8 5l11 7-11 7z`,e,!0),Ei=(e=20)=>G(Si,e,!0),Di=(e=20)=>G(`M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3`,e),Oi=(e=20)=>G(Ci.idee.d,e,!1,2),ki=(e=18)=>G(`M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM9 10h.01M15 10h.01M8.5 14.5a4.5 4.5 0 0 0 7 0`,e,!1,2.2),Ai=(e=14)=>G(`M8 3h8M9 3v6l-3 4h12l-3-4V3M12 13v8`,e),ji=(e=14)=>G(`M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7v5l3 2`,e,!1,2.4),Mi=(e=14)=>G(`M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9`,e),Ni=(e=14)=>G(`M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4`,e,!1,2.6),Pi=(e=20)=>G(`M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 4 15.5V12a1.5 1.5 0 0 1 3 0v2`,e),Fi=(e=22)=>G(`M3.5 9h17v11.5h-17zM2.5 9h19M12 9v11.5M12 9c-2.5 0-5-1.2-5-3.2 0-1.5 1.3-2.3 2.6-2C11.2 4.2 12 6.5 12 9zM12 9c2.5 0 5-1.2 5-3.2 0-1.5-1.3-2.3-2.6-2C12.8 4.2 12 6.5 12 9z`,e,!1,2);function Ii(e=54){return y`<svg class="cochon" width=${e} height=${e} viewBox="0 0 48 48" aria-hidden="true">
    ${De`<ellipse cx="23" cy="27" rx="15" ry="11.5" stroke="currentColor" stroke-width="2.2" class="corps"></ellipse>
    <path d="M14 18l-1.5-6 6 3.5" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" class="corps"></path>
    <rect x="36" y="23" width="6" height="7" rx="2.5" stroke="currentColor" stroke-width="2.2" class="corps"></rect>
    <path d="M17 37.5v4M29 37.5v4M19 15.5h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"></path>`}
    ${De`<circle cx="30" cy="24" r="1.6" fill="currentColor"></circle><circle cx="23" cy="8" r="4.5" fill="#f7c234" stroke="#b07a00" stroke-width="1.6"></circle>`}
  </svg>`}var Li=y`<svg class="icone-eclair" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M11 15H6l7-14v8h5l-7 14v-8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"></path>
</svg>`,Ri=y`<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
  <path d="M9 3v12M3 9h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"></path>
</svg>`,zi=300;function Bi(e){switch(e){case`deconnecte`:return w.etat.deconnecte;case`indisponible`:return w.etat.indisponible;case`session_expiree`:return w.etat.sessionExpiree;default:return``}}var Vi=y`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"></path>
</svg>`,Hi=y`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`,Ui=y`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z" stroke="currentColor" stroke-width="1.8" fill="none"></path>
  <path d="M19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7.6 7.6 0 0 1-2 1.2L14.8 21h-3.6l-.3-2.4a7.6 7.6 0 0 1-2-1.2l-1.9.7-2-3.4 1.6-1.2a7.7 7.7 0 0 1 0-2.4L3 9.9l2-3.4 1.9.7a7.6 7.6 0 0 1 2-1.2L9.2 3h3.6l.3 2.4a7.6 7.6 0 0 1 2 1.2l1.9-.7 2 3.4-1.6 1.2a7.7 7.7 0 0 1 0 2.4z" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"></path>
</svg>`,Wi=y`<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;E(`kf-entete`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},epinglees:{attribute:!1},courante:{attribute:!1},etatClient:{type:String},etroit:{type:Boolean},menuVues:{type:Boolean},enfant:{attribute:!1},ecran:{type:Boolean},creation:{type:String},parametres:{type:Boolean},modeEnfants:{type:Boolean},interrupteur:{attribute:!1},aValider:{type:Number},retourAuto:{type:Boolean},titre:{attribute:!1},lienPanneau:{type:Boolean},menuHA:{type:Boolean},modeles:{type:Boolean},menuModeles:{type:Boolean},_maintien:{state:!0}};horloge=We;_minuterieMaintien=null;_ignorerClic=!1;_minuterieClic=null;surCreer=()=>void 0;surModeles=()=>void 0;surParametres=()=>void 0;surModeEnfants=()=>void 0;surAValider=()=>void 0;surRetourAuto=()=>void 0;surOnglet=()=>void 0;surRecherche=()=>void 0;surMenuVues=()=>void 0;surPasMoi=()=>void 0;surLienPanneau=()=>void 0;constructor(){super(),this.ctx=null,this.vue=null,this.epinglees=[],this.courante=null,this.etatClient=`arrete`,this.etroit=!1,this.menuVues=!1,this.enfant=null,this.ecran=!1,this.creation=``,this.modeles=!1,this.menuModeles=!1,this.parametres=!1,this.modeEnfants=!1,this.interrupteur=null,this.aValider=0,this.retourAuto=!1,this.titre=null,this.lienPanneau=!1,this.menuHA=!0,this._maintien=!1}disconnectedCallback(){super.disconnectedCallback(),this._arreterMaintien(),this._annulerOubliClic(),this._ignorerClic=!1}_debutMaintien(){this.interrupteur===`maintenu`&&this._minuterieMaintien===null&&(this._maintien=!0,this._minuterieMaintien=this.horloge.setTimeout(()=>{this._minuterieMaintien=null,this._maintien=!1,this._ignorerClic=!0,this.surModeEnfants()},ri))}_arreterMaintien(){this._minuterieMaintien!==null&&this.horloge.clearTimeout(this._minuterieMaintien),this._minuterieMaintien=null,this._maintien=!1}_annulerOubliClic(){this._minuterieClic!==null&&this.horloge.clearTimeout(this._minuterieClic),this._minuterieClic=null}_relachement(){this._arreterMaintien(),this._ignorerClic&&(this._annulerOubliClic(),this._minuterieClic=this.horloge.setTimeout(()=>{this._minuterieClic=null,this._ignorerClic=!1},zi))}_interrupteur(){let e=this.interrupteur;if(!e)return x;let t=e===`maintenu`,n=e=>e.key===`Enter`||e.key===` `;return y`<button
      type="button"
      role="switch"
      class="interrupteur-enfants ${this._maintien?`maintien`:``}"
      aria-checked=${this.modeEnfants?`true`:`false`}
      data-appui=${e}
      @click=${()=>{this._ignorerClic?this._ignorerClic=!1:t||this.surModeEnfants()}}
      @pointerdown=${()=>{this._ignorerClic=!1,this._debutMaintien()}}
      @pointerup=${()=>this._relachement()}
      @pointerleave=${()=>this._relachement()}
      @pointercancel=${()=>this._relachement()}
      @contextmenu=${e=>{(t||this._minuterieMaintien!==null)&&e.preventDefault()}}
      @keydown=${e=>{n(e)&&(e.repeat?e.preventDefault():(this._ignorerClic=!1,t&&(e.preventDefault(),this._debutMaintien())))}}
      @keyup=${e=>{n(e)&&this._relachement()}}
    >
      <span class="glissiere" aria-hidden="true"><span></span></span>
      <span class="anneau-maintien" aria-hidden="true"></span>
      <span class="icone-mode" aria-hidden="true">${ki(18)}</span>
      <span class="libelle-court">${w.enfants.mode}</span>
      ${t?y`<span class="visuellement-cache">${w.enfants.maintenir}</span>`:x}
    </button>`}_lienPanneau(){return this.lienPanneau?y`<a
      class="bouton lien-panneau"
      href="/kanban-familial"
      @click=${e=>{e.preventDefault(),this.surLienPanneau()}}
      ><span class="icone-lien" aria-hidden="true">${Wi}</span
      ><span class="libelle-court">${w.carteMurale.ouvrirKanban}</span></a
    >`:x}_titre(e){let t=this.titre??e;return t?y`<h1>${t}</h1>`:x}_boutonsP1d(){let e=this.ctx?.actif??!1;return y`${this._lienPanneau()}${this._interrupteur()}${this.retourAuto?y`<button
          type="button"
          class="bouton petit retour-auto"
          title=${w.enfants.retourAutoAide}
          @click=${()=>this.surRetourAuto()}
        >
          ${w.enfants.retourAuto}
        </button>`:x}${this.aValider>0?y`<button
          type="button"
          class="bouton a-valider-entete"
          aria-label=${w.enfants.aValider.boutonNombre(this.aValider)}
          @click=${()=>this.surAValider()}
        >
          <span class="icone-a-valider" aria-hidden="true">${Oi(18)}</span
          ><span class="libelle-court">${w.enfants.aValider.bouton}</span
          ><span class="nombre-a-valider" aria-hidden="true">${this.aValider}</span>
        </button>`:x}${this.modeles&&!this.etroit?y`<button
          type="button"
          class="bouton bouton-modeles-entete"
          data-modeles
          aria-expanded=${this.menuModeles?`true`:`false`}
          aria-haspopup="dialog"
          @click=${()=>this.surModeles()}
        >
          ${Li}${w.modeles.bouton}
        </button>`:x}${this.creation?y`<button
          type="button"
          class="bouton primaire creer ${this.modeEnfants&&this.creation===`simplifie`?`idee-enfant`:``}"
          ?disabled=${!e}
          aria-label=${this.creation===`complet`?w.creation.nouveauTicket:w.creation.jaiUneIdee}
          @click=${()=>this.surCreer()}
        >
          + ${this.etroit&&!this.modeEnfants?x:this.creation===`complet`?w.creation.nouveauTicket:w.creation.jaiUneIdee}
        </button>`:x}
    ${this.parametres?y`<button
          type="button"
          class="bouton-icone roue"
          aria-label=${w.parametres.entree}
          title=${w.parametres.entree}
          @click=${()=>this.surParametres()}
        >
          ${Ui}
        </button>`:x}`}_menuHA(){this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}_indicateur(){return y`<span class="puce-etat" role="status" aria-live="polite">${Bi(this.etatClient)}</span>`}_choixCourant(){return this.vue?this.courante?`enr:${this.courante}`:this.ctx&&jr(this.vue,this.ctx.acteur)?`mes-taches`:this.vue.type:``}_qui(){return this.enfant?y`<span class="qui"
        ><kf-avatar .membre=${this.enfant} .taille=${36}></kf-avatar>${w.ecran.tuEs(this.enfant.prenom)}</span
      >
      <button type="button" class="bouton" @click=${()=>this.surPasMoi()}>${w.ecran.pasMoi}</button>`:x}_listeVues(){let e=this._choixCourant(),t=[...this.ctx?.acteur?.membreId?[[`mes-taches`,w.vues.mesTaches]]:[],[`globale`,w.vues.globale],[`projet`,w.vues.projet],[`personne`,w.vues.personne],...this.epinglees.map(e=>[`enr:${e.id}`,e.nom])];return y`<select
      class="liste-vues"
      aria-label=${w.vues.choisir}
      .value=${I(e)}
      @change=${e=>this.surOnglet(e.target.value)}
    >
      ${t.map(([t,n])=>y`<option value=${t} ?selected=${t===e}>${n}</option>`)}
    </select>`}_onglets(){let e=this.vue,t=[[`globale`,w.vues.globale],[`projet`,w.vues.projet],[`personne`,w.vues.personne]];return y`<nav class="onglets-vues" aria-label=${w.vues.menu}>
      ${t.map(([t,n])=>y`<button
          type="button"
          aria-current=${!this.courante&&e?.type===t?`page`:`false`}
          @click=${()=>this.surOnglet(t)}
        >
          ${n}
        </button>`)}
      ${this.epinglees.map(e=>y`<button
          type="button"
          data-vue=${e.id}
          aria-current=${this.courante===e.id?`page`:`false`}
          @click=${()=>this.surOnglet(`enr:${e.id}`)}
        >
          ${e.nom}
        </button>`)}
    </nav>`}_etroit(){let e=this.ctx?.acteur,t=e?.membreId?this.ctx?.etat.membres.get(e.membreId):void 0;return y`<header class="entete">
      ${this.menuHA?y`<button type="button" class="bouton-icone" aria-label=${w.mobile.menu} @click=${this._menuHA}>
            ${Vi}
          </button>`:x}
      ${this._titre(w.titre)}
      ${this._indicateur()}
      ${t&&!this.enfant?y`<kf-avatar .membre=${t} .taille=${36}></kf-avatar>`:x}
      ${this.vue&&(!this.ecran||this.enfant)?this._listeVues():x}
      ${this.menuVues?y`<button type="button" class="bouton petit" @click=${()=>this.surMenuVues()}>
            ${w.vues.menu}
          </button>`:x}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}_enfants(){let e=this.vue&&this.ctx?.acteur.profil===`parent`?this.etroit?this._listeVues():this._onglets():x;return y`<header class="entete entete-enfants">
      ${this.etroit&&this.menuHA?y`<button type="button" class="bouton-icone" aria-label=${w.mobile.menu} @click=${this._menuHA}>
            ${Vi}
          </button>`:x}
      ${this._titre(w.enfants.titre)}
      ${e} ${this._indicateur()}
      <span class="espace"></span>
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}render(){if(this.modeEnfants)return this._enfants();if(this.etroit)return this._etroit();let e=this.vue,t=e&&!(this.ecran&&!this.enfant);return y`<header class="entete">
      ${this._titre(w.titre)}
      ${t?this._onglets():x}
      ${this._indicateur()}
      <span class="espace"></span>
      ${e?.type===`globale`?y`<label class="recherche">
            ${Hi}
            <input
              type="search"
              placeholder=${w.filtres.rechercher}
              aria-label=${w.filtres.rechercher}
              .value=${e.recherche}
              @input=${e=>this.surRecherche(e.target.value)}
            />
          </label>`:x}
      ${this.menuVues?y`<button type="button" class="bouton" aria-haspopup="dialog" @click=${()=>this.surMenuVues()}>
            ${w.vues.menu}
          </button>`:x}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}});var Gi=1e4;function Ki(e,t){return e.projets.get(t)?.nature_par_defaut??`coup_de_main`}function qi(e,t){return t&&e.projets.get(t)&&!e.projets.get(t)?.archive?t:[...e.projets.values()].find(e=>!e.archive)?.id??``}function Ji(e,t,n){return{titre:``,description:``,projet:n,statut:t,assignes:[],groupe:null,priorite:`normale`,echeanceDate:``,echeanceHeure:``,etiquettes:[],motif:``,relance:``,picto:null,nature:Ki(e,n),natureTouchee:!1}}function Yi(e,t){let n=e.statut===`idee`;return{titre:e.titre,description:e.description,projet:e.projet,statut:e.statut,assignes:[...e.assignes],groupe:e.groupe,priorite:e.priorite,echeanceDate:e.echeance?.date??``,echeanceHeure:e.echeance?.heure??``,etiquettes:[...e.etiquettes],motif:e.attente?.motif??``,relance:e.attente?.relance_le??``,picto:e.picto,nature:n?Ki(t,e.projet):e.nature,natureTouchee:!n}}function Xi(e,t){return e.natureTouchee?e.nature:Ki(t,e.projet)}function Zi(e,t,n){return{...e,projet:t,nature:e.natureTouchee?e.nature:Ki(n,t)}}function Qi(e,t){return{...e,nature:t,natureTouchee:!0}}function $i(e){return e.echeanceDate?{date:e.echeanceDate,heure:e.echeanceHeure||null}:null}function ea(e){return{motif:e.motif.trim(),relance_le:e.relance||null}}var ta=(e,t)=>JSON.stringify(e)===JSON.stringify(t);function na(e,t,n={}){let r={},i=t.titre.trim();return i!==e.titre&&(r.titre=i),t.description!==e.description&&(r.description=t.description),t.projet!==e.projet&&(r.projet=t.projet),t.statut!==e.statut&&(r.statut=t.statut),ta(t.assignes,e.assignes)||(r.assignes=t.assignes),t.groupe!==e.groupe&&(r.groupe=t.groupe),t.priorite!==e.priorite&&(r.priorite=t.priorite),ta($i(t),e.echeance)||(r.echeance=$i(t)),ta(t.etiquettes,e.etiquettes)||(r.etiquettes=t.etiquettes),t.statut===`en_attente`&&!ta(ea(t),e.attente)&&(r.attente=ea(t)),t.picto!==e.picto&&(r.picto=t.picto),!n.sansNature&&t.natureTouchee&&(t.nature!==e.nature||e.statut===`idee`&&t.statut!==`idee`)&&(r.nature=t.nature),r}function ra(e,t){return Object.keys(e).some(n=>JSON.stringify(e[n])!==JSON.stringify(t[n]))}function ia(e){let t={titre:e.titre.trim(),projet:e.projet,statut:e.statut};return e.description&&(t.description=e.description),e.assignes.length&&(t.assignes=e.assignes),e.groupe&&(t.groupe=e.groupe),e.priorite!==`normale`&&(t.priorite=e.priorite),e.echeanceDate&&(t.echeance=$i(e)),e.etiquettes.length&&(t.etiquettes=e.etiquettes),e.statut===`en_attente`&&(t.attente=ea(e)),e.picto&&(t.picto=e.picto),e.natureTouchee&&(t.nature=e.nature),t}function aa(e,t=null){let n=w.fiche.erreurs,r={},i=e.titre.trim();return i?i.length>200&&(r.titre=n.tropLong(200)):r.titre=n.titreVide,e.statut===`en_attente`&&(e.motif.trim()?e.motif.trim().length>200&&(r.motif=n.tropLong(200)):r.motif=n.motifVide),e.echeanceHeure&&!e.echeanceDate&&(r.heure=n.heureSansDate),e.picto!==null&&e.picto!==t&&!sn(e.picto)&&(r.picto=n.picto),e.etiquettes.length>20?r.etiquettes=n.tropEtiquettes(20):e.etiquettes.some(e=>e.length>50)&&(r.etiquettes=n.etiquetteLongue(50)),e.description.length>1e4&&(r.description=n.tropLong(Gi)),e.projet||(r.projet=n.projetVide),r}function oa(e){let t=aa(e),n={};for(let e of[`titre`,`projet`,`picto`])t[e]&&(n[e]=t[e]);return n}var sa={titre:`titre`,description:`description`,projet:`projet`,statut:`colonne`,assignes:`assignes`,groupe:`assignes`,priorite:`priorite`,echeance:`echeance`,"echeance.date":`echeance`,"echeance.heure":`heure`,etiquettes:`etiquettes`,attente:`motif`,"attente.motif":`motif`,"attente.relance_le":`relance`,picto:`picto`,nature:`nature`},ca=/* @__PURE__ */ new Set([`unauthorized`,`conflict`,`limite_en_cours`,`not_found`]);function la(e){let t=T(e);if(t===3)return{champs:{},global:{titre:w.erreurs.connexionPerdue,texte:w.fiche.connexionPerdue}};let n=Ye(e)??w.erreurs.inattendue,r={},i=!1;if(!ca.has(String(t)))for(let t of qe(e)){let e=sa[t.replace(/\[\d+\]/g,``)];e?r[e]??=n:i=!0}return{champs:r,global:!Object.keys(r).length||i?Xe(e,!1):null}}var ua=[`titre`,`colonne`,`motif`,`relance`,`assignes`,`projet`,`echeance`,`heure`,`priorite`,`nature`,`picto`,`description`,`etiquettes`];function da(e){let t=/* @__PURE__ */ new Set;for(let n of e.tickets.values())for(let e of n.etiquettes)t.add(e);return[...t].sort((e,t)=>e.localeCompare(t,`fr`))}function fa(e,t){let n=[...e];for(let e of t.split(`,`)){let t=e.trim();t&&!n.includes(t)&&n.push(t)}return n}var pa=[`une_fois`,`jour`,`semaine`,`mois`],ma=[`dates_fixes`,`apres_fin`],ha=[`tour_de_role`,`ensemble`,`premier`],ga=[`le_jour_meme`,`des_que_faite`],_a=[`jamais`,`le`,`apres`],va=[`MO`,`TU`,`WE`,`TH`,`FR`,`SA`,`SU`],ya={jour:`DAILY`,semaine:`WEEKLY`,mois:`MONTHLY`};function ba(e){return(D(e).getDay()+6)%7}function xa(e,t=`une_fois`){let n=e?D(e).getDate():1;return{frequence:t,base:`dates_fixes`,apparition:`le_jour_meme`,intervalle:1,jours:e?[ba(e)]:[0],jourMois:Math.min(n,28),debut:e,heure:``,mode:`tour_de_role`,membres:[],groupe:null,fin:`jamais`,finDate:``,finNombre:10}}function Sa(e,t,n){if(e.frequence===`une_fois`&&t!==`une_fois`&&n){let r=[...n.assignes],i=n.groupe,a=!r.length&&i?`premier`:e.mode;return{...e,frequence:t,intervalle:1,membres:r,groupe:i??e.groupe,mode:a}}return{...e,frequence:t,intervalle:t===e.frequence?e.intervalle:1}}function Ca(e){if(e.frequence===`une_fois`)return``;let t=[`FREQ=${ya[e.frequence]}`];return e.intervalle>1&&t.push(`INTERVAL=${e.intervalle}`),e.base===`dates_fixes`&&(e.frequence===`semaine`&&e.jours.length&&t.push(`BYDAY=${[...e.jours].sort((e,t)=>e-t).map(e=>va[e]).join(`,`)}`),e.frequence===`mois`&&t.push(`BYMONTHDAY=${e.jourMois}`)),t.join(`;`)}function wa(e){let t=/* @__PURE__ */ new Map;for(let n of e.split(`;`)){let[e,r]=n.split(`=`);e&&r!==void 0&&t.set(e.trim().toUpperCase(),r.trim().toUpperCase())}let n=t.get(`FREQ`);return{frequence:n===`DAILY`?`jour`:n===`MONTHLY`?`mois`:`semaine`,intervalle:Number(t.get(`INTERVAL`)??`1`)||1,jours:(t.get(`BYDAY`)??``).split(`,`).map(e=>va.indexOf(e)).filter(e=>e>=0).sort((e,t)=>e-t),jourMois:Number((t.get(`BYMONTHDAY`)??``).split(`,`)[0])||1}}function Ta(e){let t=wa(e.regle),n=t.jours.length?t.jours:[ba(e.debut)];return{...t,jours:n,jourMois:t.frequence===`mois`&&e.base===`dates_fixes`?t.jourMois:Math.min(D(e.debut).getDate(),28),base:e.base,apparition:e.apparition??`le_jour_meme`,debut:e.debut,heure:e.modele.heure??``,mode:e.qui.mode,membres:[...e.qui.membres],groupe:e.modele.groupe,fin:e.fin.type,finDate:e.fin.date??``,finNombre:e.fin.nombre??10}}function Ea(e,t){let n=wa(e);return Ca({...xa(``),...n,base:t})}function Da(e){return{mode:e.mode,membres:e.mode===`premier`?[]:[...e.membres]}}function Oa(e){return e.fin===`le`?{type:`le`,date:e.finDate}:e.fin===`apres`?{type:`apres`,nombre:e.finNombre}:{type:`jamais`}}var ka=Oa;function Aa(e){return{fin:e.fin.type,finDate:e.fin.date??``,finNombre:e.fin.nombre??10}}function ja(e,t){return JSON.stringify(Oa(t))!==JSON.stringify(Oa(Aa(e)))}function Ma(e){let t=w.recurrence.erreurs;if(e.fin===`le`&&!e.finDate)return t.finDate;if(e.fin===`apres`&&(!Number.isInteger(e.finNombre)||e.finNombre<1||e.finNombre>999))return t.finNombre}function Na(e,t){return t.base!==e.base||Ca(t)!==Ea(e.regle,e.base)||JSON.stringify(Da(t))!==JSON.stringify({mode:e.qui.mode,membres:e.qui.mode===`premier`?[]:e.qui.membres})||t.mode===`premier`&&t.groupe!==e.modele.groupe}function Pa(e,t){return{titre:e.titre.trim(),projet:e.projet,description:e.description,priorite:e.priorite,etiquettes:[...e.etiquettes],groupe:t.mode===`premier`?t.groupe:null,heure:t.heure||null,picto:e.picto,nature:e.natureTouchee?e.nature:null}}function Fa(e,t,n,r){let i=n.titre.trim();return{titre:i===t.titre?e.titre:i,projet:n.projet===t.projet?e.projet:n.projet,description:n.description===t.description?e.description:n.description,priorite:n.priorite===t.priorite?e.priorite:n.priorite,etiquettes:((e,t)=>JSON.stringify(e)!==JSON.stringify(t))(n.etiquettes,t.etiquettes)?[...n.etiquettes]:[...e.etiquettes],groupe:r.mode===`premier`?r.groupe:null,heure:r.heure||null,picto:n.picto===t.picto?e.picto:n.picto,nature:n.nature===t.nature?e.nature:n.nature}}function Ia(e,t){let n={regle:Ca(e),base:e.base,apparition:e.apparition,qui:Da(e),modele:t};return e.debut&&(n.debut=e.debut),e.fin!==`jamais`&&(n.fin=ka(e)),n}function La(e,t,n){let r={},i=Ca(t);t.base!==e.base&&(r.base=t.base),t.apparition!==(e.apparition??`le_jour_meme`)&&(r.apparition=t.apparition),(t.base!==e.base||i!==Ea(e.regle,e.base))&&(r.regle=i);let a=Da(t);JSON.stringify(a)!==JSON.stringify({mode:e.qui.mode,membres:e.qui.mode===`premier`?[]:e.qui.membres})&&(r.qui=a);let o=ka(t),s=ka({...t,fin:e.fin.type,finDate:e.fin.date??``,finNombre:e.fin.nombre??0});JSON.stringify(o)!==JSON.stringify(s)&&(r.fin=o);let c=e=>JSON.stringify([e.titre,e.projet,e.description,e.priorite,e.etiquettes,e.groupe,e.heure,e.picto,e.nature]);return c(n)!==c(e.modele)&&(r.modele=n),r}function Ra(e,t,n=3,r=!1){let i={regle:Ca(e),base:e.base,qui:Da(e),nombre:n};return t?(i.recurrence_id=t,r&&(i.recalculer=!0)):e.debut&&(i.debut=e.debut),e.fin!==`jamais`&&(i.fin=ka(e)),e.heure&&(i.heure=e.heure),e.mode===`premier`&&e.groupe&&(i.groupe=e.groupe),i}function za(e,t=!1){let n=w.recurrence.erreurs,r={};if(e.frequence===`une_fois`)return r;(!Number.isInteger(e.intervalle)||e.intervalle<1||e.intervalle>99)&&(r.rythme=n.intervalle),e.frequence===`semaine`&&e.base===`dates_fixes`&&!e.jours.length&&(r.jours=n.jours),t&&!e.debut&&(r.debut=n.debut),e.mode===`premier`?e.groupe||(r.qui=n.groupe):e.membres.length||(r.qui=n.membres);let i=Ma(e);return i&&(r.fin=i),r}var Ba={regle:`rythme`,base:`rythme`,debut:`debut`,qui:`qui`,"qui.mode":`qui`,"qui.membres":`qui`,"modele.groupe":`qui`,groupe:`qui`,fin:`fin`,"fin.type":`fin`,"fin.date":`fin`,"fin.nombre":`fin`,"modele.heure":`heure`,heure:`heure`},Va=/* @__PURE__ */ new Set([`unauthorized`,`conflict`,`limite_en_cours`,`not_found`]);function Ha(e){let t=T(e);if(t===3)return{repeter:{},fiche:{},global:{titre:w.erreurs.connexionPerdue,texte:w.fiche.connexionPerdue}};let n=Ye(e)??w.erreurs.inattendue,r={},i={},a=!1;if(!Va.has(String(t)))for(let t of qe(e)){let e=t.replace(/\[\d+\]/g,``),o=Ba[e],s=e.startsWith(`modele.`)?sa[e.slice(7)]:void 0;o?r[o]??=n:s?i[s]??=n:a=!0}return{repeter:r,fiche:i,global:!Object.keys(r).length&&!Object.keys(i).length||a?Xe(e,!1):null}}var Ua=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`short`,year:`numeric`}),Wa=new Intl.DateTimeFormat(`fr-FR`,{weekday:`short`,day:`numeric`,month:`short`});function Ga(e){return e.length<=1?e.join(``):`${e.slice(0,-1).join(`, `)} ${w.recurrence.et} ${e[e.length-1]}`}function Ka(e,t){let n=e.membres.get(t);return n?n.archive?w.archives.mention(n.prenom):n.prenom:t}function qa(e){let[t,n]=e.split(`:`).map(Number);return n?`${t} h ${String(n).padStart(2,`0`)}`:`${t} h`}function K(e){return Wa.format(D(e))}function Ja(e,t){let n=w.recurrence;if(e.frequence===`une_fois`)return``;let r=e.intervalle,i;if(e.base===`apres_fin`)i=n.apresFinie(r,e.frequence);else if(e.frequence===`jour`)i=n.tousLesJours(r);else if(e.frequence===`semaine`){let t=[...e.jours].sort((e,t)=>e-t).map(e=>n.leJour(n.joursLongs[e]??``));i=t.length?`${n.toutesLesSemaines(r)} ${Ga(t)}`:n.toutesLesSemaines(r)}else i=`${n.tousLesMois(r)} ${n.leJourDuMois(e.jourMois)}`;let a=e.heure?n.avant(qa(e.heure)):``,o=``;if(e.mode===`premier`)e.groupe&&(o=n.resumePremier(t.groupes.get(e.groupe)?.nom??e.groupe));else if(e.membres.length){let r=e.membres.map(e=>Ka(t,e));o=e.mode===`tour_de_role`?n.resumeTour(r.join(`, `)):n.resumeEnsemble(Ga(r))}let s=``;return e.fin===`le`&&e.finDate&&(s=n.jusquau(Ua.format(D(e.finDate)))),e.fin===`apres`&&(s=n.nFois(e.finNombre)),`${i}${a}${o}${s}${n.resumeApparition[e.apparition]}`}function Ya(e,t){return Ja(Ta(e),t)}function Xa(e,t){return e.assignes.length?Ga(e.assignes.map(e=>Ka(t,e))):e.groupe?w.recurrence.premierQuiLaPrend:``}function Za(e,t,n){let r=Xa(e,t),i=r?`${K(e.date)}, ${r}`:K(e.date);return n===`le_jour_meme`?`${i} ${w.recurrence.apparaitCeJourLa}`:i}function Qa(e){return e.apparition??`le_jour_meme`}function $a(e){return!!(e.active&&e.attendue_le)}function eo(e,t,n,r){let i=n?.prochaines[0];if(!e.active||!i)return null;let a=n.carte_ouverte===t.id,o=!!i.attendue&&t.occurrence===e.derniere_occurrence;if(!a&&!o)return null;let s=w.recurrence,c=s.prochaine(K(i.date),Xa(i,r));return Qa(e)===`le_jour_meme`?`${c} ${s.apparaitCeJourLa}`:c}function to(e,t,n){let r=[...e],i=r.indexOf(t),a=i+n;return i<0||a<0||a>=r.length||([r[i],r[a]]=[r[a],r[i]]),r}function no(e,t){return e.includes(t)?e.filter(e=>e!==t):[...e,t]}function ro(e,t){for(let n of t.tickets.values())if(n.recurrence_id===e.id&&n.occurrence===e.derniere_occurrence&&n.statut!==`fait`)return n}var io=y`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;E(`kf-repeter`,class extends k{static properties={ctx:{attribute:!1},brouillon:{attribute:!1},situation:{type:String},erreurs:{attribute:!1},desactive:{type:String},recurrenceId:{type:String},proposerRecalcul:{type:Boolean},recalculer:{type:Boolean},recalculerProchaine:{type:Boolean},attendueLe:{type:String},aujourdhui:{type:String},_apercu:{state:!0},_calcul:{state:!0},_erreursApercu:{state:!0}};apercu=()=>Promise.reject(/* @__PURE__ */ Error(`aperçu indisponible`));surChanger=()=>void 0;surRecalculer=()=>void 0;_numero=0;_cle=null;_minuterie=null;constructor(){super(),this.situation=`creation`,this.erreurs={},this.desactive=null,this.recurrenceId=null,this.proposerRecalcul=!1,this.recalculer=!1,this.recalculerProchaine=!1,this.attendueLe=null,this.aujourdhui=``,this._apercu=null,this._calcul=!1,this._erreursApercu={}}disconnectedCallback(){super.disconnectedCallback(),this._annuler(),this._numero+=1,this._cle=null}updated(e){(e.has(`brouillon`)||e.has(`recalculer`)||e.has(`proposerRecalcul`))&&this._planifier()}_annuler(){this._minuterie!==null&&clearTimeout(this._minuterie),this._minuterie=null}_planifier(){this._annuler();let e=this.brouillon;if(!e||e.frequence===`une_fois`){this._cle=null,this._numero+=1,this._apercu=null,this._calcul=!1;return}if(Object.keys(this._locales()).length){this._cle=null,this._numero+=1,this._apercu=null,this._calcul=!1,this._erreursApercu={};return}let t=this.situation===`edition`&&this.proposerRecalcul&&this.recalculer,n=Ra(e,this.recurrenceId,3,t),r=JSON.stringify(n);r!==this._cle&&(this._minuterie=setTimeout(()=>{this._minuterie=null,this._lire(n,r)},300))}async _lire(e,t){let n=++this._numero;this._cle=t,this._calcul=!0;try{let t=await this.apercu(e);if(n!==this._numero||!this.isConnected)return;this._apercu=t,this._erreursApercu={}}catch(e){if(n!==this._numero||!this.isConnected)return;this._cle=null,this._apercu=null;let{repeter:t}=Ha(e);this._erreursApercu=Object.keys(t).length?t:{rythme:w.erreurs.inattendue}}finally{n===this._numero&&(this._calcul=!1)}}_locales(){return za(this.brouillon,this.situation!==`edition`)}_maj(e){let t={...this.brouillon,...e};this.brouillon=t,this.surChanger(t)}_erreur(e){let t=this.erreurs[e]??this._erreursApercu[e];return t?y`<span class="erreur-champ" id="kf-repeter-erreur-${e}">${t}</span>`:x}_invalide(e){let t=this.erreurs[e]??this._erreursApercu[e];return{invalide:t?`true`:`false`,decrit:t?`kf-repeter-erreur-${e}`:void 0}}_segment(e,t,n,r,i,a,o={}){let s=o.partie?this._invalide(o.partie):{invalide:`false`,decrit:void 0};return y`<div class="champ-fiche">
      <span id=${e} class="etiquette-champ">${t}</span>
      <div
        class="segment-fiche ${o.classe??``}"
        role="radiogroup"
        aria-labelledby=${e}
        aria-invalid=${s.invalide}
        aria-describedby=${s.decrit??x}
      >
        ${n.map((e,t)=>y`<button
            type="button"
            role="radio"
            data-valeur=${e}
            data-champ=${t===0&&o.partie?`repeter-${o.partie}`:x}
            aria-checked=${e===r?`true`:`false`}
            ?disabled=${o.desactive?.(e)??!1}
            @click=${()=>a(e)}
          >
            ${i(e)}
          </button>`)}
      </div>
    </div>`}_frequences(){let e=w.recurrence,t=this.brouillon;return y`${this._segment(`kf-fiche-lbl-repeter`,y`${io} ${w.fiche.repeter}`,pa,t.frequence,t=>e.frequences[t],e=>this._maj({frequence:e,intervalle:e===this.brouillon.frequence?this.brouillon.intervalle:1}),{classe:`frequences`,desactive:e=>this.desactive!==null||this.situation===`edition`&&e===`une_fois`})}
      ${this.desactive?y`<span class="aide">${this.desactive}</span>`:x}`}_bases(){let e=w.recurrence,t=this.brouillon;return y`<div class="champ-fiche">
      <span id="kf-repeter-lbl-base" class="etiquette-champ">${e.elleRevient}</span>
      <div class="choix-bases" role="radiogroup" aria-labelledby="kf-repeter-lbl-base">
        ${ma.map(n=>y`<button
            type="button"
            role="radio"
            class="choix-base"
            data-valeur=${n}
            aria-checked=${t.base===n?`true`:`false`}
            @click=${()=>this._maj({base:n})}
          >
            <strong>${e.bases[n]}</strong>
            <span class="aide">${e.basesAide[n]}</span>
          </button>`)}
      </div>
    </div>`}_apparitions(){let e=w.recurrence,t=this.brouillon,n=this.situation===`edition`&&this.attendueLe&&t.apparition===`des_que_faite`?e.changementModeAide(K(this.attendueLe)):null;return y`<div class="champ-fiche">
      <span id="kf-repeter-lbl-apparition" class="etiquette-champ">${e.apparition}</span>
      <div
        class="choix-bases choix-apparitions"
        role="radiogroup"
        aria-labelledby="kf-repeter-lbl-apparition"
        aria-describedby=${n?`kf-repeter-aide-apparition`:x}
      >
        ${ga.map(n=>y`<button
            type="button"
            role="radio"
            class="choix-base"
            data-valeur=${n}
            aria-checked=${t.apparition===n?`true`:`false`}
            @click=${()=>this._maj({apparition:n})}
          >
            <strong>${e.apparitions[n]}</strong>
            <span class="aide">${e.apparitionsAide[n]}</span>
          </button>`)}
      </div>
      ${n?y`<span class="aide aide-apparition" id="kf-repeter-aide-apparition">${n}</span>`:x}
    </div>`}_intervalle(){let e=w.recurrence,t=this.brouillon;if(t.frequence===`une_fois`)return y``;let n=t.frequence,r=this._invalide(`rythme`);return y`<div class="champ-fiche">
      <div class="ligne-intervalle" role="group" aria-label=${e.intervalle} aria-invalid=${r.invalide}
        aria-describedby=${r.decrit??x}>
        <span>${e.tousLes(n)}</span>
        <button
          type="button"
          class="bouton-rond"
          data-champ="repeter-rythme"
          aria-label=${e.moins}
          ?disabled=${t.intervalle<=1}
          @click=${()=>this._maj({intervalle:Math.max(1,this.brouillon.intervalle-1)})}
        >
          −
        </button>
        <output class="valeur-intervalle" aria-live="polite">${t.intervalle}</output>
        <button
          type="button"
          class="bouton-rond"
          aria-label=${e.plus}
          ?disabled=${t.intervalle>=99}
          @click=${()=>this._maj({intervalle:Math.min(99,this.brouillon.intervalle+1)})}
        >
          +
        </button>
        <span>${e.unite(n,t.intervalle)}</span>
      </div>
      ${this._erreur(`rythme`)}
    </div>`}_jours(){let e=w.recurrence,t=this.brouillon,n=this._invalide(`jours`);return y`<div class="champ-fiche">
      <span id="kf-repeter-lbl-jours" class="etiquette-champ">${e.jours}</span>
      <div
        class="jours-semaine"
        role="group"
        aria-labelledby="kf-repeter-lbl-jours"
        aria-invalid=${n.invalide}
        aria-describedby=${n.decrit??x}
      >
        ${e.joursCourts.map((n,r)=>{let i=t.jours.includes(r);return y`<button
            type="button"
            class="jour"
            data-jour=${r}
            data-champ=${r===0?`repeter-jours`:x}
            aria-pressed=${i?`true`:`false`}
            aria-label=${e.joursLongs[r]??n}
            @click=${()=>{let e=this.brouillon.jours;this._maj({jours:e.includes(r)?e.filter(e=>e!==r):[...e,r].sort((e,t)=>e-t)})}}
          >
            ${n}
          </button>`})}
      </div>
      ${this._erreur(`jours`)}
    </div>`}_jourDuMois(){let e=w.recurrence,t=this.brouillon,n=[...Array.from({length:28},(e,t)=>t+1),-1];return n.includes(t.jourMois)||n.splice(28,0,t.jourMois),y`<div class="champ-fiche">
      <label for="kf-repeter-jour-mois" class="etiquette-champ">${e.jourDuMois}</label>
      <div class="ligne-intervalle">
        <span>${e.le}</span>
        <select
          id="kf-repeter-jour-mois"
          class="champ court"
          .value=${I(String(t.jourMois))}
          @change=${e=>this._maj({jourMois:Number(e.target.value)})}
        >
          ${n.map(n=>y`<option value=${String(n)} ?selected=${n===t.jourMois}>
              ${n===-1?e.dernierJour:String(n)}
            </option>`)}
        </select>
        <span>${e.duMois}</span>
      </div>
    </div>`}_debutEtHeure(){let e=w.recurrence,t=this.brouillon,n=this._invalide(`debut`),r=this._invalide(`heure`);return y`<div class="rang-fiche deux-egaux">
      ${this.situation===`edition`?x:y`<div class="champ-fiche">
            <label for="kf-repeter-debut">${e.commenceLe}</label>
            <input
              id="kf-repeter-debut"
              data-champ="repeter-debut"
              class="champ"
              type="date"
              aria-invalid=${n.invalide}
              aria-describedby=${n.decrit??x}
              .value=${I(t.debut)}
              @input=${e=>this._maj({debut:e.target.value})}
            />
            ${this._erreur(`debut`)}
          </div>`}
      <div class="champ-fiche">
        <label for="kf-repeter-heure">${e.aFaireAvant} <span class="aide">· ${e.aFaireAvantAide}</span></label>
        <input
          id="kf-repeter-heure"
          data-champ="repeter-heure"
          class="champ"
          type="time"
          aria-invalid=${r.invalide}
          aria-describedby=${r.decrit??x}
          .value=${I(t.heure)}
          @input=${e=>this._maj({heure:e.target.value})}
        />
        ${this._erreur(`heure`)}
      </div>
    </div>`}_qui(){let e=w.recurrence,t=this.brouillon,{etat:n}=this.ctx,r=this._invalide(`qui`),i=[...n.membres.values()].filter(e=>!e.archive||t.membres.includes(e.id)),a=[...n.groupes.values()].filter(e=>!e.archive||t.groupe===e.id);return y`${this._segment(`kf-repeter-lbl-qui`,e.qui,ha,t.mode,t=>e.modes[t],e=>this._maj({mode:e}),{classe:`modes-qui`,partie:`qui`})}
      ${t.mode===`premier`?y`<div
            class="groupe-puces"
            role="group"
            aria-label=${e.groupe}
            aria-invalid=${r.invalide}
            aria-describedby=${r.decrit??x}
          >
            ${a.map(e=>y`<button
                type="button"
                class="puce"
                data-groupe=${e.id}
                aria-pressed=${t.groupe===e.id?`true`:`false`}
                @click=${()=>this._maj({groupe:this.brouillon.groupe===e.id?null:e.id})}
              >
                ${e.archive?w.archives.mention(e.nom):e.nom}
              </button>`)}
          </div>`:y`<div
              class="groupe-puces"
              role="group"
              aria-label=${e.membres}
              aria-invalid=${r.invalide}
              aria-describedby=${r.decrit??x}
            >
              ${i.map(e=>y`<button
                  type="button"
                  class="puce membre"
                  data-membre=${e.id}
                  aria-pressed=${t.membres.includes(e.id)?`true`:`false`}
                  @click=${()=>this._maj({membres:no(this.brouillon.membres,e.id)})}
                >
                  <kf-avatar .membre=${e} .taille=${24}></kf-avatar>${e.archive?w.archives.mention(e.prenom):e.prenom}
                </button>`)}
            </div>
            ${t.mode===`tour_de_role`&&t.membres.length>1?this._ordre():x}`}
      ${this._erreur(`qui`)}`}_ordre(){let e=w.recurrence,t=this.brouillon,{etat:n}=this.ctx;return y`<div class="ordre">
      <span class="aide" id="kf-repeter-lbl-ordre">${e.ordre}</span>
      <ol class="ordre-rotation" aria-labelledby="kf-repeter-lbl-ordre">
      ${t.membres.map((r,i)=>{let a=n.membres.get(r),o=a?.prenom??r;return y`<li class="rang-rotation" data-membre=${r}>
          <button
            type="button"
            class="bouton-rond petit"
            aria-label=${e.reculer(o)}
            ?disabled=${i===0}
            @click=${()=>this._maj({membres:to(this.brouillon.membres,r,-1)})}
          >
            ‹
          </button>
          <span class="qui"><kf-avatar .membre=${a} .taille=${22}></kf-avatar>${i+1}. ${o}</span>
          <button
            type="button"
            class="bouton-rond petit"
            aria-label=${e.avancer(o)}
            ?disabled=${i===t.membres.length-1}
            @click=${()=>this._maj({membres:to(this.brouillon.membres,r,1)})}
          >
            ›
          </button>
        </li>`})}
      </ol>
    </div>`}_fin(){let e=w.recurrence,t=this.brouillon,n=this._invalide(`fin`);return y`${this._segment(`kf-repeter-lbl-fin`,e.sarrete,_a,t.fin,t=>e.fins[t],e=>this._maj({fin:e}),{classe:`fins`,partie:`fin`})}
      ${t.fin===`le`?y`<input
            class="champ court"
            type="date"
            data-champ="repeter-fin"
            aria-label=${e.dateFin}
            min=${t.debut||x}
            aria-invalid=${n.invalide}
            aria-describedby=${n.decrit??x}
            .value=${I(t.finDate)}
            @input=${e=>this._maj({finDate:e.target.value})}
          />`:x}
      ${t.fin===`apres`?y`<div class="ligne-intervalle">
            <input
              class="champ court"
              type="number"
              data-champ="repeter-fin"
              min="1"
              max=${999}
              aria-label=${e.nombreFois}
              aria-invalid=${n.invalide}
              aria-describedby=${n.decrit??x}
              .value=${I(String(t.finNombre))}
              @input=${e=>this._maj({finNombre:Number(e.target.value)})}
            />
            <span>${e.fois}</span>
          </div>`:x}
      ${this._erreur(`fin`)}`}_resume(){let e=w.recurrence,t=this.brouillon,{etat:n}=this.ctx,r=this._locales(),i=Object.values(r)[0],a=this._apercu,o=t.base===`apres_fin`&&a?.prochaines.length?this.situation===`edition`?a.prochaines[0]:a.prochaines[1]:void 0;return y`<div class="resume-repeter" aria-live="polite" aria-label=${e.resume}>
      <p class="resume-en-clair">${Ja(t,n)}</p>
      ${i?y`<p class="erreur-champ">${i}</p>`:y`<ul class="prochaines ${this._calcul?`calcul`:``}" aria-busy=${this._calcul?`true`:`false`}>
            ${(a?.prochaines??[]).map(e=>{let t=Xa(e,n),r=e.assignes.length===1?n.membres.get(e.assignes[0]):void 0;return y`<li class="puce-date" data-date=${e.date}>
                ${r?y`<kf-avatar .membre=${r} .taille=${22}></kf-avatar>`:x}
                <span>${K(e.date)}${t?` · ${t}`:``}</span>
              </li>`})}
            ${a&&!a.prochaines.length?y`<li class="aide">${e.plusAucune}</li>`:x}
          </ul>`}
      ${i?x:this._premiereApparaitra()}
      ${t.base===`dates_fixes`?y`<p class="aide ligne-regle">${e.ligneDatesFixes}</p>`:o?y`<p class="aide ligne-regle exemple-apres-fin">${e.exempleApresFin(K(o.date))}</p>`:x}
    </div>`}_premiereApparaitra(){let e=this._apercu?.prochaines[0];return this.situation!==`creation`||this.brouillon.apparition!==`le_jour_meme`||!e||!this.aujourdhui||e.date<=this.aujourdhui?x:y`<p class="aide premiere-apparaitra">${w.recurrence.premiereApparaitra(K(e.date))}</p>`}render(){let e=this.brouillon;if(!e)return x;let t=w.recurrence,n=e.frequence!==`une_fois`;return y`<div class="repeter ${n?`ouvert`:``}">
      ${this._frequences()}
      ${n?y`<div class="section-repeter">
            ${this._bases()} ${this._intervalle()}
            ${e.frequence===`semaine`&&e.base===`dates_fixes`?this._jours():x}
            ${e.frequence===`mois`&&e.base===`dates_fixes`?this._jourDuMois():x}
            ${this._apparitions()} ${this._debutEtHeure()} ${this._qui()} ${this._fin()} ${this._resume()}
            ${this.situation===`edition`&&this.proposerRecalcul?y`<label class="case-recalcul">
                  <input
                    type="checkbox"
                    name="recalculer"
                    .checked=${I(this.recalculer)}
                    @change=${e=>this.surRecalculer(e.target.checked)}
                  />
                  <span
                    ><strong>${this.recalculerProchaine?t.recalculerProchaine:t.recalculer}</strong>
                    <span class="aide"
                      >${this.recalculerProchaine?t.recalculerProchaineAide:t.recalculerAide}</span
                    ></span
                  >
                </label>`:x}
            ${this.situation===`edition`?y`<p class="aide mention-partages">${t.mentionPartages}</p>`:x}
          </div>`:x}
    </div>`}});var ao=/[.,;:!?]+$/,oo=[{re:/`([^`\n]+)`/,creer:e=>({t:`code`,v:e[1]})},{re:/\[([^\]\n]+)\]\((https:\/\/[^\s)<>"']+)\)/,creer:e=>({t:`lien`,href:e[2],enfants:q(e[1])})},{re:/\*\*([^*\n]+?)\*\*/,creer:e=>({t:`gras`,enfants:q(e[1])})},{re:/\*([^*\n]+)\*/,creer:e=>({t:`italique`,enfants:q(e[1])})},{re:/(?<![\p{L}\p{N}_])_([^_\n]+)_(?![\p{L}\p{N}_])/u,creer:e=>({t:`italique`,enfants:q(e[1])})},{re:/https:\/\/[^\s<>"'()]+/,creer:e=>({t:`lien`,href:e[0],enfants:[{t:`texte`,v:e[0]}]})}];function so(e){return e?[{t:`texte`,v:e}]:[]}function q(e){let t=null;for(let n of oo){let r=n.re.exec(e);if(!r)continue;let i=r[0].length,a=n.creer(r);if(a.t===`lien`&&a.enfants.length===1&&a.enfants[0].t===`texte`&&a.href===r[0]){let e=r[0].replace(ao,``);i=e.length,a={t:`lien`,href:e,enfants:[{t:`texte`,v:e}]}}(!t||r.index<t.index)&&(t={index:r.index,fin:r.index+i,noeud:a})}return t?[...so(e.slice(0,t.index)),t.noeud,...q(e.slice(t.fin))]:so(e)}var co=/^(#{1,3})\s+(.*)$/,lo=/^\s*[-*]\s+(.*)$/,uo=/^\s*\d{1,3}[.)]\s+(.*)$/,fo=/^\[([ xX])\]\s+(.*)$/;function po(e){let t=[],n=[],r=null,i=()=>{if(!n.length)return;let e=[];n.forEach((t,n)=>{n>0&&e.push({t:`saut`}),e.push(...q(t))}),t.push({t:`paragraphe`,enfants:e}),n=[]},a=()=>{r&&t.push({t:`liste`,...r}),r=null};for(let o of e.replace(/\r\n?/g,`
`).split(`
`)){let e=o.trimEnd();if(!e.trim()){i(),a();continue}let s=co.exec(e);if(s){i(),a(),t.push({t:`titre`,niveau:s[1].length,enfants:q(s[2])});continue}let c=lo.exec(e),l=c?null:uo.exec(e);if(c||l){i();let e=!!l;r&&r.ordonnee!==e&&a(),r||={ordonnee:e,elements:[]};let t=(c??l)?.[1]??``,n=e?null:fo.exec(t);r.elements.push(n?{coche:n[1]!==` `,enfants:q(n[2])}:{coche:null,enfants:q(t)})}else a(),n.push(e)}return i(),a(),t}function mo(e){return y`${e.map(e=>{switch(e.t){case`texte`:return e.v;case`saut`:return y`<br />`;case`gras`:return y`<strong>${mo(e.enfants)}</strong>`;case`italique`:return y`<em>${mo(e.enfants)}</em>`;case`code`:return y`<code>${e.v}</code>`;case`lien`:return y`<a href=${e.href} target="_blank" rel="noopener noreferrer">${mo(e.enfants)}</a>`}})}`}function ho(e){switch(e.t){case`paragraphe`:return y`<p>${mo(e.enfants)}</p>`;case`titre`:return y`<p class="md-titre md-titre-${e.niveau}"><strong>${mo(e.enfants)}</strong></p>`;case`liste`:{let t=e.elements.map(e=>y`<li class=${e.coche===null?``:`case`}>
          ${e.coche===null?x:y`<span class="md-case" role="img" aria-label=${e.coche?`fait`:`à faire`}
                >${e.coche?`☑`:`☐`}</span
              >`}${mo(e.enfants)}
        </li>`);return e.ordonnee?y`<ol>${t}</ol>`:y`<ul>${t}</ul>`}}}E(`kf-markdown`,class extends k{static properties={texte:{type:String}};constructor(){super(),this.texte=``}render(){return y`<div class="markdown">${po(this.texte??``).map(ho)}</div>`}});var go=3e3,_o=[`obligatoire`,`coup_de_main`],vo=[`basse`,`normale`,`haute`],yo=y`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path>
</svg>`;E(`kf-fiche`,class extends k{static properties={ctx:{attribute:!1},demande:{attribute:!1},ticket:{attribute:!1},simplifie:{type:Boolean},aujourdhui:{type:String},ouvrirIcones:{type:Boolean},_brouillon:{state:!0},_erreurs:{state:!0},_global:{state:!0},_envoi:{state:!0},_confirmation:{state:!0},_conflit:{state:!0},_onglet:{state:!0},_saisieEtiquette:{state:!0},_texteSauve:{state:!0},_succes:{state:!0},_choixIdee:{state:!0},_regle:{state:!0},_erreursRepeter:{state:!0},_recalculer:{state:!0},_apercuRegle:{state:!0}};api=null;surEnregistrerModele=null;surFermer=()=>void 0;_origine=null;_initial=null;_regleOrigine=null;_regleInitiale=null;_minuterieSucces=null;constructor(){super(),this.ticket=void 0,this.simplifie=!1,this.aujourdhui=``,this.ouvrirIcones=!1,this._brouillon=null,this._erreurs={},this._global=null,this._envoi=!1,this._confirmation=null,this._conflit=null,this._onglet=`ecrire`,this._saisieEtiquette=``,this._texteSauve=null,this._succes=null,this._choixIdee=`idee`,this._regle=null,this._erreursRepeter={},this._recalculer=!1,this._apercuRegle=null}set confirmationInitiale(e){this._confirmation=e}disconnectedCallback(){super.disconnectedCallback(),this._minuterieSucces!==null&&clearTimeout(this._minuterieSucces),this._minuterieSucces=null}_fermerApresEnvoi(){this.isConnected&&this.surFermer()}willUpdate(){if(!this._brouillon){let e=this.demande;if(e.mode===`edition`&&this.ticket)this._origine=this.ticket,this._brouillon=Yi(this.ticket,this.ctx.etat),this._initial=this._brouillon,this._initialiserRegle();else if(e.mode===`creation`){this._brouillon=Ji(this.ctx.etat,e.statut,e.projet),this._initial=this._brouillon,this._initialiserRegle();let t=this.ctx.etat.reglages;this._choixIdee=t.enfants_creent_directement&&(e.statut===`a_faire`||!t.boite_a_idees)?`moi`:`idee`}}let e=this._origine;e&&this.ticket&&!this._envoi&&this.ticket.version>e.version&&this._conflit===null&&(this._conflit=`ailleurs`)}firstUpdated(){L(this.querySelector(`dialog`)),this.querySelector(`input[name=titre]`)?.focus(),this._regleOrigine&&this._lireApercuRegle()}get _regleEditee(){let e=this._origine?.recurrence_id;return e?this.ctx.etat.recurrences.get(e):void 0}get _situation(){return this.demande.mode===`creation`?`creation`:this._regleOrigine?`edition`:`conversion`}get _repete(){return!!(this._regle&&this._regle.frequence!==`une_fois`&&this._repeterDesactive()===null)}_initialiserRegle(){let e=this._regleEditee;this._regleOrigine=e??null,this._regle=e?Ta(e):xa(this.aujourdhui),this._regleInitiale=this._regle,this._recalculer=!1,this._erreursRepeter={}}async _lireApercuRegle(){let e=this._regleOrigine,t=this.api;if(e&&t)try{let n=await t.apercuRecurrence({recurrence_id:e.id,nombre:1});this.isConnected&&(this._apercuRegle=n)}catch{}}_repeterDesactive(){if(this.demande.mode!==`edition`||this._regleOrigine)return null;let e=this._origine?.statut;if(e===`idee`)return w.recurrence.desactiveIdee;if(e===`fait`)return w.recurrence.desactiveFait;let t=this._brouillon?.statut;return t===`fait`?w.recurrence.desactiveColonneFait:t===`idee`?w.recurrence.desactiveColonneIdee:null}_changerRegle(e){let t=this._regle,n=e;t&&t.frequence!==e.frequence&&(n=Sa(t,e.frequence,this._b),this.demande.mode===`creation`&&n.frequence!==`une_fois`&&this._maj({statut:`a_faire`})),this._regle=n,Object.keys(this._erreursRepeter).length&&(this._erreursRepeter={})}_suivanteEnClair(){let e=this._regleEditee,t=this._apercuRegle,n=t?.prochaines[0];return!e?.active||!n||t.carte_ouverte!==this._origine?.id?null:Za(n,this.ctx.etat)}_derniereDeRegleQuiAttend(e){return!!(e&&$a(e)&&this._origine?.occurrence===e.derniere_occurrence)}_echecRegle(e){if(T(e)===`version_conflict`){this._conflit=`refus`,this._global=null;return}let{repeter:t,fiche:n,global:r}=Ha(e);this._erreursRepeter=t,this._erreurs=n,this._global=r,this._focusErreur()}get _b(){return this._brouillon}_maj(e){this._brouillon={...this._b,...e};let t=Object.keys(e);if(t.length&&Object.keys(this._erreurs).length){let e={...this._erreurs},n={statut:`colonne`,echeanceDate:`echeance`,echeanceHeure:`heure`,relance:`relance`,groupe:`assignes`};for(let r of t)delete e[n[r]??r];this._erreurs=e}}get _disparu(){return this.demande.mode===`edition`&&!this.ticket}_fermer=e=>{e?.preventDefault(),this.surFermer()};get _modifie(){if(this._succes||!this._initial||!this._brouillon)return!1;let e=this._regle!==null&&this._regleInitiale!==null&&JSON.stringify(this._regle)!==JSON.stringify(this._regleInitiale);return ra(this._initial,this._brouillon)||e||this._saisieEtiquette.trim()!==``}_fermerSiRienAPerdre(){this._modifie?this._confirmation=`abandonner`:this.surFermer()}_surAnnulation=e=>{e.preventDefault(),this._confirmation?this._confirmation=null:this._fermerSiRienAPerdre()};async _focusErreur(){await this.updateComplete;let e=ua.find(e=>this._erreurs[e]);if(e)this.querySelector(`[data-champ="${e}"]`)?.focus();else{let e=[`rythme`,`jours`,`debut`,`heure`,`qui`,`fin`].find(e=>this._erreursRepeter[e]);if(e){await this.querySelector(`kf-repeter`)?.updateComplete,this.querySelector(`[data-champ="repeter-${e}"]`)?.focus();return}this.querySelector(`.erreur-globale`)?.focus()}}_echec(e){if(T(e)===`version_conflict`){this._conflit=`refus`,this._global=null;return}let{champs:t,global:n}=la(e);this._erreurs=t,this._global=n,this._focusErreur()}async _executer(e){if(!this.api||this._envoi)return!1;this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){return this._echec(e),!1}finally{this._envoi=!1}}async _enregistrer(e){e?.preventDefault();let t=this.api;if(!t||this._disparu)return;let n=this._b,r=this.simplifie?oa(n):aa(n,this._origine?.picto??null);if(this._erreurs=r,Object.keys(r).length){this._focusErreur();return}if(this.simplifie){let e=this.ctx.acteur.membreId,r=this._creationDirecte(),i={titre:n.titre.trim(),projet:n.projet,statut:r?`a_faire`:`idee`};if(r&&e&&(i.assignes=[e]),n.picto&&(i.picto=n.picto),await this._executer(()=>t.creer(i))){if(!this.isConnected)return;this._succes=r?w.fiche.ticketCree:w.fiche.ideePartie,this._minuterieSucces=setTimeout(()=>{this._minuterieSucces=null,this._fermerApresEnvoi()},go)}return}if(this._regleOrigine){await this._enregistrerCarteRecurrente(t);return}let i=this._regle;if(i&&this._repete){let e=za(i,!0);if(this._erreursRepeter=e,Object.keys(e).length){this._focusErreur();return}}if(this.demande.mode===`creation`){if(i&&this._repete){let e=Ia(i,Pa(n,i));await this._executerRegle(()=>t.creerRecurrence(e))&&this._fermerApresEnvoi();return}await this._executer(()=>t.creer(ia(n)))&&this._fermerApresEnvoi();return}let a=this._origine,o=na(a,n);if(i&&this._repete){let e=a;if(Object.keys(o).length){if(!await this._executer(async()=>{e=await t.modifier(a.id,a.version,o)}))return;this._recalerOrigine(e)}let n={...Ia(i,Pa(this._b,i)),ticket_id:e.id,version:e.version};await this._executerRegle(()=>t.creerRecurrence(n))&&this._fermerApresEnvoi()}else Object.keys(o).length?await this._executer(()=>t.modifier(a.id,a.version,o))&&this._fermerApresEnvoi():this.surFermer()}async _enregistrerCarteRecurrente(e){let t=this._regleOrigine,n=this._regle,r=za(n,!1);if(this._erreursRepeter=r,Object.keys(r).length){this._focusErreur();return}let i=this._origine,a=this._b,o=na(i,a),s=La(t,n,Fa(t.modele,i,a,n));if(this._recalculer&&Na(t,n)&&Object.keys(s).length&&(s.recalculer_carte_ouverte=!0),!Object.keys(o).length&&!Object.keys(s).length){this.surFermer();return}let c=async()=>{if(!Object.keys(o).length)return!0;let t=i,n=await this._executer(async()=>{t=await e.modifier(i.id,i.version,o)});return n&&this._recalerOrigine(t),n},l=async()=>{if(!Object.keys(s).length)return!0;let n={},r=await this._executerRegle(async()=>{n.resultat=await e.modifierRecurrence(t.id,t.version,s)});return r&&n.resultat&&this._recalerRegle(n.resultat.recurrence),r};if(o.statut===`fait`){if(delete s.recalculer_carte_ouverte,!await l()||!await c())return}else if(!await c()||!await l())return;this._fermerApresEnvoi()}_recalerRegle(e){this._regleOrigine=e,this._regleInitiale=this._regle}_recalerOrigine(e){this._origine=e,this._initial=Yi(e,this.ctx.etat),this._conflit===`ailleurs`&&(this._conflit=null)}async _executerRegle(e){if(!this.api||this._envoi)return!1;this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){return this._echecRegle(e),!1}finally{this._envoi=!1}}async _valider(){let e=this.api,t=this._origine;if(!e||!t||this._disparu)return;let n=this._b,r=aa(n,t.picto);this._erreurs=r,Object.keys(r).length?this._focusErreur():await this._executer(async()=>{let r=na(t,n,{sansNature:!0}),i=t;Object.keys(r).length&&(i=await e.modifier(t.id,t.version,r),this._origine=i,this._conflit===`ailleurs`&&(this._conflit=null)),await e.valider(i,n.natureTouchee?n.nature:void 0)})&&this._fermerApresEnvoi()}async _confirmer(){let e=this.api,t=this._origine,n=this._confirmation;if(!e||!t||!n||n===`abandonner`)return;if(n===`arreter`){await this._activerRegle(!1);return}let r=await this._executer(()=>n===`ecarter`?e.ecarter(t):n===`archiver`?e.archiver(t):e.supprimer(t));this._confirmation=null,r&&this._fermerApresEnvoi()}async _activerRegle(e){let t=this.api,n=this._regleOrigine;if(!t||!n)return;let r=await this._executerRegle(()=>t.activerRecurrence(n.id,n.version,e));this._confirmation=null,r&&this._fermerApresEnvoi()}_recharger(){let e=this.ticket;if(!e)return;let t=this._b.description,n=this._origine?.description??``;this._texteSauve=t!==n&&t!==e.description?t:null,this._origine=e,this._brouillon=Yi(e,this.ctx.etat),this._initial=this._brouillon,this._initialiserRegle(),this._regleOrigine&&this._lireApercuRegle(),this._conflit=null,this._erreurs={},this._global=null}_ajouterEtiquettes(){this._saisieEtiquette.trim()&&(this._maj({etiquettes:fa(this._b.etiquettes,this._saisieEtiquette)}),this._saisieEtiquette=``)}_aria(e){let t=this._erreurs[e];return{invalide:t?`true`:`false`,decrit:t?`kf-fiche-erreur-${e}`:void 0}}_erreur(e){let t=this._erreurs[e];return t?y`<span class="erreur-champ" id="kf-fiche-erreur-${e}">${t}</span>`:x}_pictoGrand(){let e=this._b.picto,t=P(e);return!e||!t?x:y`<span class="picto-grand" role="img" aria-label=${w.fiche.pictoChoisi}
      >${t===`emoji`?e:y`<kf-icone .icone=${e} .repli=${e.slice(4)}></kf-icone>`}</span
    >`}_champTitre(){let e=this._aria(`titre`);return y`<div class="champ-fiche">
      <label for="kf-fiche-titre">${w.fiche.titre}</label>
      <div class="ligne-titre">
        ${this._pictoGrand()}
        <input
          id="kf-fiche-titre"
          name="titre"
          data-champ="titre"
          class="champ"
          maxlength=${200}
          required
          placeholder=${w.fiche.titreExemple}
          aria-invalid=${e.invalide}
          aria-describedby=${e.decrit??x}
          .value=${I(this._b.titre)}
          @input=${e=>this._maj({titre:e.target.value})}
        />
      </div>
      ${this._erreur(`titre`)}
    </div>`}_champProjet(e){let{etat:t}=this.ctx,n=this._b,r=[...t.projets.values()].filter(e=>!e.archive||e.id===n.projet),i=this._aria(`projet`);return y`<div class="champ-fiche">
      <label for="kf-fiche-projet">${w.fiche.projet}</label>
      <select
        id="kf-fiche-projet"
        data-champ="projet"
        class="champ"
        ?disabled=${e}
        aria-invalid=${i.invalide}
        aria-describedby=${i.decrit??x}
        .value=${I(n.projet)}
        @change=${e=>{this._brouillon=Zi(this._b,e.target.value,t)}}
      >
        ${r.map(e=>y`<option value=${e.id} ?selected=${e.id===n.projet}>
            ${e.nom}${e.archive?` (${w.fiche.archive})`:``}
          </option>`)}
      </select>
      ${this._erreur(`projet`)}
    </div>`}_radios(e,t,n,r,i,a,o,s=!1){let c=this._aria(o);return y`<div class="champ-fiche">
      <span id=${e} class="etiquette-champ">${t}</span>
      <div
        class="segment-fiche"
        role="radiogroup"
        aria-labelledby=${e}
        aria-invalid=${c.invalide}
        aria-describedby=${c.decrit??x}
      >
        ${n.map((e,t)=>y`<button
            type="button"
            role="radio"
            data-valeur=${e}
            data-champ=${t===0?o:x}
            aria-checked=${e===r?`true`:`false`}
            ?disabled=${this._envoi||s}
            @click=${()=>a(e)}
          >
            ${i(e)}
          </button>`)}
      </div>
      ${this._erreur(o)}
    </div>`}_champAttente(){let e=this._b,t=this._aria(`motif`),n=this._aria(`relance`);return y`<div class="rang-fiche">
      <div class="champ-fiche large">
        <label for="kf-fiche-motif">${w.fiche.motif}</label>
        <input
          id="kf-fiche-motif"
          data-champ="motif"
          class="champ"
          maxlength=${200}
          placeholder=${w.fiche.motifExemple}
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??x}
          .value=${I(e.motif)}
          @input=${e=>this._maj({motif:e.target.value})}
        />
        ${this._erreur(`motif`)}
      </div>
      <div class="champ-fiche">
        <label for="kf-fiche-relance">${w.fiche.relance}</label>
        <input
          id="kf-fiche-relance"
          data-champ="relance"
          class="champ"
          type="date"
          min=${this.aujourdhui||x}
          aria-invalid=${n.invalide}
          aria-describedby=${n.decrit??x}
          .value=${I(e.relance)}
          @input=${e=>this._maj({relance:e.target.value})}
        />
        ${this._erreur(`relance`)}
      </div>
    </div>`}_champAssignes(e=w.fiche.assignes){let{etat:t}=this.ctx,n=this._b,r=this._aria(`assignes`);return y`<div class="champ-fiche">
      <span id="kf-fiche-lbl-qui" class="etiquette-champ">${e}</span>
      <div
        class="groupe-puces"
        role="group"
        aria-labelledby="kf-fiche-lbl-qui"
        aria-invalid=${r.invalide}
        aria-describedby=${r.decrit??x}
      >
        ${[...t.membres.values()].filter(e=>!e.archive||n.assignes.includes(e.id)).map((e,t)=>{let r=n.assignes.includes(e.id);return y`<button
            type="button"
            class="puce membre"
            data-membre=${e.id}
            data-champ=${t===0?`assignes`:x}
            aria-pressed=${r?`true`:`false`}
            @click=${()=>this._maj({assignes:this._b.assignes.includes(e.id)?this._b.assignes.filter(t=>t!==e.id):[...this._b.assignes,e.id]})}
          >
            <kf-avatar .membre=${e} .taille=${24}></kf-avatar>${e.archive?w.archives.mention(e.prenom):e.prenom}
          </button>`})}
        <span class="mention ou-groupe">${w.fiche.ouGroupe}</span>
        ${[...t.groupes.values()].filter(e=>!e.archive||n.groupe===e.id).map(e=>{let t=n.groupe===e.id;return y`<button
            type="button"
            class="puce"
            data-groupe=${e.id}
            aria-pressed=${t?`true`:`false`}
            @click=${()=>this._maj({groupe:this._b.groupe===e.id?null:e.id})}
          >
            ${e.archive?w.archives.mention(e.nom):e.nom}
          </button>`})}
      </div>
      ${this._erreur(`assignes`)}
    </div>`}_champEcheance(){let e=this._b,t=this._aria(`echeance`),n=this._aria(`heure`);return y`<div class="champ-fiche">
      <label for="kf-fiche-echeance">${w.fiche.echeance}</label>
      <div class="ligne-echeance">
        <input
          id="kf-fiche-echeance"
          data-champ="echeance"
          class="champ"
          type="date"
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??x}
          .value=${I(e.echeanceDate)}
          @input=${e=>{let t=e.target.value;this._maj(t?{echeanceDate:t}:{echeanceDate:``,echeanceHeure:``})}}
        />
        <input
          data-champ="heure"
          class="champ"
          type="time"
          aria-label=${w.fiche.heure}
          ?disabled=${!e.echeanceDate&&!e.echeanceHeure}
          aria-invalid=${n.invalide}
          aria-describedby=${n.decrit??x}
          .value=${I(e.echeanceHeure)}
          @input=${e=>this._maj({echeanceHeure:e.target.value})}
        />
      </div>
      ${this._erreur(`echeance`)} ${this._erreur(`heure`)}
    </div>`}_champNature(){let{etat:e}=this.ctx,t=this._b,n=Xi(t,e),r=e.projets.get(t.projet),i=this.demande.mode===`edition`&&this._origine?.statut===`idee`,a=this.demande.mode===`creation`?w.fiche.natureProjet(r?.nom??``,w.natures[r?.nature_par_defaut??`coup_de_main`]):i&&!t.natureTouchee?w.fiche.natureIdee:w.fiche.natureTicket;return y`${this._radios(`kf-fiche-lbl-nature`,y`${w.fiche.nature} <span class="aide">· ${w.fiche.natureAide}</span>`,_o,n,e=>e===`coup_de_main`?w.natures.coupDeMainEtoile:w.natures.obligatoire,e=>this._brouillon=Qi(this._b,e),`nature`)}
      <span class="aide aide-nature">${a}</span>`}_champDescription(){let e=this._b,t=this._aria(`description`);return y`<div class="champ-fiche">
      <div class="tete-description">
        <label for="kf-fiche-description">${w.fiche.description}</label>
        <div class="onglets-description" role="tablist">
          ${[`ecrire`,`apercu`].map(e=>y`<button
              type="button"
              role="tab"
              aria-selected=${this._onglet===e?`true`:`false`}
              @click=${()=>this._onglet=e}
            >
              ${e===`ecrire`?w.fiche.ecrire:w.fiche.apercu}
            </button>`)}
        </div>
      </div>
      ${this._onglet===`ecrire`?y`<textarea
            id="kf-fiche-description"
            data-champ="description"
            class="champ"
            rows="4"
            maxlength=${Gi}
            aria-invalid=${t.invalide}
            aria-describedby=${t.decrit??x}
            .value=${I(e.description)}
            @input=${e=>this._maj({description:e.target.value})}
          ></textarea>`:y`<div class="description apercu-markdown" role="tabpanel">
            ${e.description.trim()?y`<kf-markdown .texte=${e.description}></kf-markdown>`:y`<span class="mention">${w.fiche.apercuVide}</span>`}
          </div>`}
      ${this._texteSauve===null?x:y`<div class="texte-sauve">
            <span class="etiquette-champ">${w.fiche.votreTexte}</span>
            <textarea class="champ" readonly rows="3" .value=${this._texteSauve}></textarea>
          </div>`}
      ${this._erreur(`description`)}
    </div>`}_champEtiquettes(){let e=this._b,t=this._aria(`etiquettes`),n=da(this.ctx.etat).filter(t=>!e.etiquettes.includes(t));return y`<div class="champ-fiche">
      <label for="kf-fiche-etiquette" class="etiquette-champ">${w.fiche.etiquettes}</label>
      <div class="groupe-puces etiquettes">
        ${e.etiquettes.map(e=>y`<span class="puce-etiquette"
            >${e}<button
              type="button"
              class="retirer"
              aria-label=${w.fiche.retirerEtiquette(e)}
              @click=${()=>this._maj({etiquettes:this._b.etiquettes.filter(t=>t!==e)})}
            >
              ×
            </button></span
          >`)}
        <input
          id="kf-fiche-etiquette"
          data-champ="etiquettes"
          class="champ etiquette"
          list="kf-fiche-suggestions"
          placeholder=${w.fiche.nouvelleEtiquette}
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??x}
          .value=${I(this._saisieEtiquette)}
          @input=${e=>{let t=e.target.value;t.includes(`,`)?(this._saisieEtiquette=t,this._ajouterEtiquettes()):this._saisieEtiquette=t}}
          @keydown=${e=>{e.key===`Enter`&&(e.preventDefault(),this._ajouterEtiquettes())}}
        />
        <datalist id="kf-fiche-suggestions">
          ${n.map(e=>y`<option value=${e}></option>`)}
        </datalist>
        <button type="button" class="bouton petit" @click=${()=>this._ajouterEtiquettes()}>
          ${w.fiche.ajouterEtiquette}
        </button>
      </div>
      ${this._erreur(`etiquettes`)}
    </div>`}_repeter(){let e=this._regle,t=this._regleOrigine,n=this.api,r=this._derniereDeRegleQuiAttend(t),i=!!(t&&$a(t));return y`<kf-repeter
      .ctx=${this.ctx}
      .brouillon=${e}
      .situation=${this._situation}
      .erreurs=${this._erreursRepeter}
      .desactive=${this._repeterDesactive()}
      .recurrenceId=${t?.id??null}
      .proposerRecalcul=${!!(t&&Na(t,e)&&(this.ticket?.statut!==`fait`||r))}
      .recalculer=${this._recalculer}
      .recalculerProchaine=${i}
      .attendueLe=${t&&$a(t)?t.attendue_le??null:null}
      .aujourdhui=${this.aujourdhui}
      .apercu=${e=>n?n.apercuRecurrence(e):Promise.reject(/* @__PURE__ */ Error(`api absente`))}
      .surChanger=${e=>this._changerRegle(e)}
      .surRecalculer=${e=>this._recalculer=e}
    ></kf-repeter>`}_historiqueRecurrente(e){let t=w.recurrence,{etat:n}=this.ctx,r=this._origine,i=e.cree_par?n.membres.get(e.cree_par)?.prenom??null:null,a=this._apercuRegle,o=[t.historique(i,ct(e.cree_le))];a?.nb_faites!==null&&a?.nb_faites!==void 0&&o.push(t.dejaFaite(a.nb_faites)),r.occurrence&&o.push(t.carteNumero(r.occurrence));let s=this._regleEditee??e,c=a?.carte_ouverte===r.id,l=eo(s,r,a,n);return s.active?l?o.push(l):c&&a?.terminee&&o.push(t.derniereFois):o.push(s.terminee_le?t.termineeLe(ct(s.terminee_le)):t.arretee),y`<p class="historique historique-recurrente">${o.join(` · `)}</p>`}_historique(){let e=this._origine;if(!e)return x;if(this._regleOrigine)return this._historiqueRecurrente(this._regleOrigine);let t=e.cree_par?this.ctx.etat.membres.get(e.cree_par)?.prenom??null:null;return y`<p class="historique">
      ${w.fiche.historique(t,lt(e.cree_le),lt(e.maj_le),!!e.cree_par_systeme)}
    </p>`}_bandeaux(){let e=[];return this._disparu?e.push(y`<div class="bandeau erreur" role="alert">${w.fiche.disparu}</div>`):this._conflit&&e.push(y`<div class="bandeau alerte conflit-fiche" role="alert">
        <span
          >${w.fiche.modifieAilleurs}
          ${this._conflit===`refus`?y`<strong>${w.fiche.nonEnregistre}</strong>`:x}</span
        >
        <button type="button" class="bouton primaire" @click=${()=>this._recharger()}>
          ${w.fiche.recharger}
        </button>
      </div>`),this._global&&e.push(y`<div class="bandeau erreur erreur-globale" role="alert" tabindex="-1">
        <strong>${this._global.titre}</strong> ${this._global.texte}
      </div>`),e}_pied(){let e=this._confirmation;if(e){let t=w.fiche.confirmer,n=w.recurrence,r=e===`supprimer`||e===`archiver`?this._suivanteEnClair():null,i=this._regleEditee,a=!!(i&&Qa(i)===`le_jour_meme`),o=a?n.confirmerArchiverJourMeme:n.confirmerArchiver,s=a?n.confirmerSupprimerJourMeme:n.confirmerSupprimer,[c,l]=e===`ecarter`?[t.ecarter,t.boutonEcarter]:e===`archiver`?[r?o(r):t.archiver,t.boutonArchiver]:e===`abandonner`?[t.abandonner,t.boutonAbandonner]:e===`arreter`?[n.confirmerArreter,n.boutonArreter]:[r?s(r):t.supprimer,t.boutonSupprimer];return y`<div class="fiche-pied">
        <kf-confirmation-inline
          .texte=${c}
          .libelle=${l}
          .danger=${e===`supprimer`||e===`abandonner`||e===`arreter`}
          .occupe=${this._envoi}
          .surConfirmer=${()=>e===`abandonner`?this.surFermer():void this._confirmer()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation-inline>
      </div>`}let t=this.demande.mode===`edition`&&!this.simplifie,n=t&&this._origine?.statut===`idee`,r=this._envoi||!this.ctx.actif,i=this._disparu;return y`<div class="fiche-pied">
      ${t&&!i?this._piedRecurrence(r):x}
      ${t&&!i?y`<button
              type="button"
              class="bouton texte-erreur"
              ?disabled=${r}
              @click=${()=>this._confirmation=`supprimer`}
            >
              ${w.fiche.supprimer}
            </button>
            ${n?y`<button
                  type="button"
                  class="bouton"
                  ?disabled=${r}
                  @click=${()=>this._confirmation=`ecarter`}
                >
                  ${w.fiche.ecarter}
                </button>`:y`<button
                  type="button"
                  class="bouton"
                  ?disabled=${r}
                  @click=${()=>this._confirmation=`archiver`}
                >
                  ${w.fiche.archiver}
                </button>`}
            ${this.surEnregistrerModele&&this.ticket?y`<button
                  type="button"
                  class="bouton enregistrer-comme-modele"
                  ?disabled=${r}
                  @click=${()=>this.ticket&&this.surEnregistrerModele?.(this.ticket)}
                >
                  ${w.fiche.enregistrerCommeModele}
                </button>`:x}`:x}
      <span class="espace"></span>
      <button type="button" class="bouton annuler" @click=${this._fermer}>
        ${i?w.actions.fermer:w.fiche.annuler}
      </button>
      ${n&&!i?y`<button type="button" class="bouton succes" ?disabled=${r} @click=${()=>void this._valider()}>
            ${w.fiche.valider}
          </button>`:x}
      ${i?x:y`<button type="submit" class="bouton primaire enregistrer" ?disabled=${r}>
            ${this._envoi?w.fiche.envoi:w.fiche.enregistrer}
          </button>`}
    </div>`}_piedRecurrence(e){let t=this._regleEditee;if(!this._regleOrigine||!t)return x;let n=w.recurrence;return t.active?y`<button
        type="button"
        class="bouton texte-erreur arreter-repetition"
        ?disabled=${e}
        @click=${()=>this._confirmation=`arreter`}
      >
        ${io}${n.arreter}
      </button>`:t.terminee_le?y`<span class="mention repetition-terminee"
        >${n.termineeLe(ct(t.terminee_le))}</span
      >`:y`<button
      type="button"
      class="bouton reprendre-repetition"
      ?disabled=${e}
      @click=${()=>void this._activerRegle(!0)}
    >
      ${io}${n.reprendre}
    </button>`}_champColonne(e){let t=this._b;return y`${this._radios(`kf-fiche-lbl-colonne`,w.fiche.colonne,H,t.statut,e=>y`<span class="pastille" style=${j({background:M[e]})}></span
        >${w.colonnes[e]}`,e=>this._maj({statut:e}),`colonne`,e)}${e?y`<span class="aide colonne-fixee">${w.recurrence.colonneFixee}</span>`:x}`}_champPriorite(){return this._radios(`kf-fiche-lbl-priorite`,w.fiche.priorite,vo,this._b.priorite,e=>w.apercu.priorites[e],e=>this._maj({priorite:e}),`priorite`)}_selecteurPicto(){return y`<kf-selecteur-picto
      .valeur=${this._b.picto}
      .origine=${this._origine?.picto??null}
      .ouvert=${this.ouvrirIcones}
      .erreur=${this._erreurs.picto??``}
      .surChoisir=${e=>this._maj({picto:e})}
    ></kf-selecteur-picto>`}_corpsComplet(){if(this._regleOrigine)return this._corpsRecurrente();let e=this._b,t=this.demande.mode===`creation`&&this._repete;return y`${this._champTitre()} ${this._champColonne(t)}
    ${e.statut===`en_attente`?this._champAttente():x}
    ${t?x:this._champAssignes()}
    <div class="rang-fiche ${t?``:`trois`}">
      ${this._champProjet(!1)} ${t?x:this._champEcheance()}
      ${this._champPriorite()}
    </div>
    <div class="champ-fiche bloc-nature">${this._champNature()}</div>
    ${this._selecteurPicto()} ${this._repeter()} ${this._champDescription()} ${this._champEtiquettes()}
    ${this.demande.mode===`edition`?this._historique():x}`}_corpsRecurrente(){let e=this._b,t=w.recurrence;return y`${this._champTitre()} ${this._selecteurPicto()}
      <div class="rang-fiche">${this._champProjet(!1)} ${this._champPriorite()}</div>
      <div class="champ-fiche bloc-nature">${this._champNature()}</div>
      ${this._champDescription()} ${this._champEtiquettes()}
      <fieldset class="champ-fiche cette-carte">
        <legend class="etiquette-champ">${t.cetteCarte}</legend>
        ${this._champColonne(!1)} ${e.statut===`en_attente`?this._champAttente():x}
        ${this._champEcheance()} ${this._champAssignes(t.cetteFois)}
      </fieldset>
      ${this._repeter()} ${this._historique()}`}_creationDirecte(){let e=this.ctx.etat.reglages;return e.enfants_creent_directement&&(this._choixIdee===`moi`||!e.boite_a_idees)}_corpsSimplifie(){let e=this.ctx.etat.reglages,t=e.enfants_creent_directement&&e.boite_a_idees;return y`${this._champTitre()} ${this._champProjet(!1)}
      <kf-selecteur-picto
        .valeur=${this._b.picto}
        .ouvert=${this.ouvrirIcones}
        .erreur=${this._erreurs.picto??``}
        .surChoisir=${e=>this._maj({picto:e})}
      ></kf-selecteur-picto>
      ${t?y`<div class="champ-fiche">
            <span id="kf-fiche-lbl-choix" class="etiquette-champ">${w.fiche.choixIdee}</span>
            <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-fiche-lbl-choix">
              ${[`idee`,`moi`].map(e=>y`<button
                  type="button"
                  role="radio"
                  data-valeur=${e}
                  aria-checked=${this._choixIdee===e?`true`:`false`}
                  @click=${()=>this._choixIdee=e}
                >
                  ${e===`idee`?w.fiche.cestUneIdee:w.fiche.jeMenOccupe}
                </button>`)}
            </div>
          </div>`:x}`}_titreFiche(){return this.simplifie?this.ctx.etat.reglages.enfants_creent_directement&&this.demande.mode===`creation`&&this.demande.statut===`a_faire`?w.creation.nouveauTicket:w.creation.jaiUneIdee:this.demande.mode===`creation`?w.creation.nouveauTicket:this._regleOrigine?w.recurrence.ticketRecurrent:w.fiche.titreFiche}render(){if(!this._brouillon)return x;let e=this.ctx.etat.projets.get(this._b.projet);return y`<dialog
      class=${[`fiche`,this.ctx.etroit?`plein-ecran`:``,this.simplifie?`simplifiee`:``].filter(Boolean).join(` `)}
      aria-labelledby="kf-fiche-titre"
      @cancel=${this._surAnnulation}
      @click=${e=>yn(e)&&!this._confirmation&&this._fermerSiRienAPerdre()}
    >
      <form class="fiche-form" novalidate @submit=${e=>void this._enregistrer(e)}>
        <div class="fiche-tete">
          <span class="projet-fiche"
            ><span class="pastille" style=${j({background:N(e?.couleur)})}></span
            >${e?.nom??``}</span
          >
          <h2 id="kf-fiche-titre" class=${this._regleOrigine?`titre-recurrent`:``}>
            ${e?`· `:``}${this._regleOrigine?io:x}${this._titreFiche()}
          </h2>
          <button type="button" class="bouton-icone fermer" aria-label=${w.fiche.fermer} @click=${this._fermer}>
            ${yo}
          </button>
        </div>
        ${this._succes?y`<div class="fiche-corps"><p class="succes-idee" role="status">${this._succes}</p></div>`:y`<div class="fiche-corps">
                ${this._bandeaux()} ${this.simplifie?this._corpsSimplifie():this._corpsComplet()}
              </div>
              ${this._pied()}`}
      </form>
    </dialog>`}});var bo=`kanban_familial_vues`,xo=1e4,So=Symbol(`expiration`),Co=[`globale`,`projet`,`personne`],wo=[`aucun`,`projet`,`personne`],To=e=>e===null||Array.isArray(e)&&e.every(e=>typeof e==`string`);function Eo(e){if(!e||typeof e!=`object`)return null;let t=e;return typeof t.id!=`string`||!t.id||typeof t.nom!=`string`||t.nom.trim().length===0||t.nom.length>40||!Co.includes(t.type)||!wo.includes(t.regroupement)||!To(t.projets)||!To(t.membres)||t.groupe!==null&&typeof t.groupe!=`string`||typeof t.epinglee!=`boolean`?null:{id:t.id,nom:t.nom,type:t.type,projets:t.projets,membres:t.membres,groupe:t.groupe,regroupement:t.regroupement,epinglee:t.epinglee}}function Do(e){if(!e||typeof e!=`object`)return[];let t=e;if(t.version!==1||!Array.isArray(t.vues))return[];let n=[];for(let e of t.vues){let t=Eo(e);if(t&&!n.some(e=>e.id===t.id)&&n.push(t),n.length>=20)break}return n}function Oo(e){return{version:1,vues:[...e]}}function ko(e,t){if(t.length>=20)return w.vues.tropDeVues;let n=e.trim();return n?n.length>40?w.vues.nomLong:null:w.vues.nomVide}function Ao(){try{if(typeof crypto<`u`&&typeof crypto.randomUUID==`function`)return crypto.randomUUID()}catch{}return`vue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}function jo(e,t){return{id:Ao(),nom:e.trim(),type:t.type,projets:t.projets?[...t.projets]:null,membres:t.membres?[...t.membres]:null,groupe:t.groupe,regroupement:t.regroupement,epinglee:!1}}function Mo(e,t){return!e.membres?.some(e=>t.membres.get(e)?.archive)&&!(e.groupe&&t.groupes.get(e.groupe)?.archive)}function No(e,t){let n=e.projets?.filter(e=>t.projets.has(e))??null,r=e.membres?.filter(e=>t.membres.has(e))??null,i=e.groupe&&t.groupes.has(e.groupe)?e.groupe:null;return{type:e.type,projets:n&&n.length?n:null,membres:r&&r.length?r:null,groupe:i,regroupement:e.regroupement,recherche:``}}var Po=class{connexion;stockageLocal;horloge;delai;_local=!1;_charge=!1;constructor(e,t,n=We,r=xo){this.connexion=e,this.stockageLocal=t,this.horloge=n,this.delai=r}get local(){return this._local}get charge(){return this._charge}async charger(){if(this.connexion){let e=null;try{let t=new Promise(t=>{e=this.horloge.setTimeout(()=>t(So),this.delai)}),n=await Promise.race([this.connexion.sendMessagePromise({type:`frontend/get_user_data`,key:bo}),t]);return n===So?(console.warn(`Kanban familial : vues non lues (délai dépassé)`),null):(this._local=!1,this._charge=!0,Do(n?.value))}catch(e){if(T(e)!==`unknown_command`)return console.warn(`Kanban familial : vues non lues`,e),null;console.warn(`Kanban familial : vues lues dans localStorage`,e)}finally{e!==null&&this.horloge.clearTimeout(e)}}return this._local=!0,this._charge=!0,this._chargerLocal()}async enregistrer(e){if(!this._charge)return!1;let t=Oo(e);if(!this._local&&this.connexion)try{return await this.connexion.sendMessagePromise({type:`frontend/set_user_data`,key:bo,value:t}),!0}catch(e){return console.warn(`Kanban familial : vues non enregistrées`,e),!1}try{return this.stockageLocal?(this.stockageLocal.setItem(bo,JSON.stringify(t)),!0):!1}catch{return!1}}_chargerLocal(){try{let e=this.stockageLocal?.getItem(bo);return e?Do(JSON.parse(e)):[]}catch{return[]}}};E(`kf-menu-vues`,class extends k{static properties={vues:{attribute:!1},_nom:{state:!0},_erreur:{state:!0}};surEnregistrer=async()=>null;surOuvrir=()=>void 0;surEpingler=async()=>null;surSupprimer=async()=>null;surFermer=()=>void 0;constructor(){super(),this.vues=[],this._nom=``,this._erreur=``}firstUpdated(){L(this.querySelector(`dialog`)),this.querySelector(`input[name=nom]`)?.focus()}_fermer=e=>{e?.preventDefault(),this.surFermer()};async _enregistrer(e){e.preventDefault();let t=await this.surEnregistrer(this._nom);this._erreur=t??``,t||(this._nom=``)}async _agir(e,t){let n=await e(t);this._erreur=n??``}render(){return y`<dialog
      aria-labelledby="kf-titre-vues"
      @cancel=${this._fermer}
      @click=${e=>yn(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-vues">${w.vues.menu}</h2>
        <form @submit=${this._enregistrer} style="display:flex;flex-direction:column;gap:8px">
          <label>
            ${w.vues.enregistrer}
            <input
              name="nom"
              type="text"
              maxlength=${50}
              placeholder=${w.vues.nom}
              aria-label=${w.vues.nom}
              .value=${this._nom}
              @input=${e=>this._nom=e.target.value}
            />
          </label>
          ${this._erreur?y`<span class="erreur" role="alert">${this._erreur}</span>`:x}
          <div class="boutons">
            <button type="submit" class="bouton primaire">${w.vues.valider}</button>
          </div>
        </form>
        ${this.vues.length===0?y`<p class="mention">${w.vues.aucune}</p>`:y`<ul class="liste-vues-enregistrees">
              ${this.vues.map(e=>y`<li data-vue=${e.id}>
                  <span class="nom">${e.nom}</span>
                  <button type="button" class="bouton petit ouvrir" @click=${()=>this.surOuvrir(e.id)}>
                    ${w.vues.ouvrir}
                  </button>
                  <button type="button" class="bouton petit epingler" @click=${()=>this._agir(this.surEpingler,e.id)}>
                    ${e.epinglee?w.vues.desepingler:w.vues.epingler}
                  </button>
                  <button type="button" class="bouton petit supprimer" @click=${()=>this._agir(this.surSupprimer,e.id)}>
                    ${w.vues.supprimer}
                  </button>
                </li>`)}
            </ul>`}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${w.vues.fermer}</button>
        </div>
      </div>
    </dialog>`}}),E(`kf-param-archives`,class extends k{static properties={ctx:{attribute:!1},_ouvert:{state:!0},_erreur:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._ouvert=!1,this._erreur=null,this._envoi=null}deplier(){this._ouvert=!0}async _reactiver(e,t,n){this._envoi=n,this._erreur=null;try{await this.appel(e,{...t,archive:!1})}catch(e){this._erreur=B(e,[]).global}finally{this._envoi=null}}render(){let e=w.parametres.archives,{etat:t}=this.ctx,n=[...t.membres.values()].filter(e=>e.archive),r=[...t.groupes.values()].filter(e=>e.archive),i=n.length+r.length;if(!i)return x;let a=w.parametres.membres;return y`<section class="carte-param archives" aria-labelledby="kf-param-archives">
      <div class="tete-param">
        <h2 id="kf-param-archives">${e.titre}</h2>
        <span class="nombre">${i}</span>
        <span class="espace"></span>
        <button
          type="button"
          class="bouton petit"
          aria-expanded=${this._ouvert?`true`:`false`}
          aria-controls="kf-param-archives-liste"
          @click=${()=>this._ouvert=!this._ouvert}
        >
          ${this._ouvert?e.masquer:e.afficher}
        </button>
      </div>
      ${this._ouvert?y`<div id="kf-param-archives-liste" class="liste-archives">
            <p class="aide">${e.aide}</p>
            ${this._erreur?y`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:x}
            ${n.length?y`<h3 class="sous-titre-param">${e.membres}</h3>
                  ${n.map(t=>y`<div class="ligne-param archive-grise" data-membre-archive=${t.id}>
                      <kf-avatar .membre=${t} .taille=${32}></kf-avatar>
                      <span class="nom-param"
                        >${t.prenom}<span class="badge-role ${t.role}">${t.role===`parent`?a.parent:a.enfant}</span></span
                      >
                      <button
                        type="button"
                        class="bouton petit reactiver"
                        aria-label=${e.reactiverNom(t.prenom)}
                        ?disabled=${this._envoi!==null||!this.ctx.actif}
                        @click=${()=>void this._reactiver(`membre/archiver`,{membre_id:t.id},`membre:${t.id}`)}
                      >
                        ${w.parametres.reactiver}
                      </button>
                    </div>`)}`:x}
            ${r.length?y`<h3 class="sous-titre-param">${e.groupes}</h3>
                  ${r.map(t=>y`<div class="ligne-param archive-grise" data-groupe-archive=${t.id}>
                      <span class="nom-param">${t.nom}</span>
                      <button
                        type="button"
                        class="bouton petit reactiver"
                        aria-label=${e.reactiverNom(t.nom)}
                        ?disabled=${this._envoi!==null||!this.ctx.actif}
                        @click=${()=>void this._reactiver(`groupe/archiver`,{groupe_id:t.id},`groupe:${t.id}`)}
                      >
                        ${w.parametres.reactiver}
                      </button>
                    </div>`)}`:x}
          </div>`:x}
    </section>`}});function J(e){return Math.max(0,e?.disponible??0)}function Fo(e){return Math.max(0,e?.reserve??0)}function Io(e,t){if(!e)return 0;let n=new Date(e.semaine_fin).getTime();return!Number.isNaN(n)&&t.getTime()>=n?0:Math.max(0,e.semaine)}function Lo(e,t){return Math.max(0,t-J(e))}function Ro(e,t){let n=J(e);return Array.from({length:Math.max(0,t)},(e,t)=>t<n)}function zo(e,t,n){return e.gains.get(bn(t,n))??0}function Bo(e,t,n){if(t.reglages.etoiles_actives===!1)return null;let r=t.membres.get(n);return!r||r.role!==`enfant`?null:e.profil===`parent`||e.profil===`enfant`&&e.membreId===n?t.etoiles.get(n)??null:null}function Vo(e,t){let n=e.projets.get(t);return n&&!n.archive?t:qi(e,null)}function Ho(e){let t=w.parametres.tirelires.lignes,n=w.parametres.tirelires.raisons,r=e.titre??``;switch(e.type){case`gain`:return t.gain(r);case`retrait`:{let i=e.cause===`sortie_fait`||e.cause===`nature`||e.cause===`assignes`?n[e.cause]:n.autre;return t.retrait(e.montant,`${i}${e.plancher?t.tirelireVide:``}`,r)}case`reservation`:return t.reservation(Math.abs(e.reserve),r);case`debit`:return t.debit(Math.abs(e.reserve),r);case`remboursement`:return t.remboursement(Math.abs(e.montant),r);case`correction`:return t.correction(e.montant,e.motif??``)}}function Uo(e,t){let n=w.parametres.tirelires;return e.par?n.par(t.membres.get(e.par)?.prenom??e.par):n.parAutomatisation}function Wo(e,t,n){for(let r of e.tickets.values())if(r.envie?.etat===`reservee`&&r.envie.membre===t&&r.titre===n)return r}E(`kf-param-etoiles`,class extends k{static properties={ctx:{attribute:!1},_correction:{state:!0},_envoi:{state:!0},_erreur:{state:!0},_journaux:{state:!0}};appel=()=>Promise.resolve();_lectures=/* @__PURE__ */ new Map;constructor(){super(),this._correction=null,this._envoi=!1,this._erreur=null,this._journaux=/* @__PURE__ */ new Map}willUpdate(e){let t=e.get(`ctx`);if(t&&this._journaux.size)for(let e of[...this._journaux.keys()])t.etat.etoiles.get(e)!==this.ctx.etat.etoiles.get(e)&&this._lireJournal(e)}_dispo(e){return J(this.ctx.etat.etoiles.get(e))}ouvrir(e){this._correction={membreId:e,montant:-2,motif:w.parametres.tirelires.motifExemple},this._lireJournal(e)}_corriger(e){this._erreur=null,this._correction=this._correction?.membreId===e?null:{membreId:e,montant:0,motif:``}}_majCorrection(e){if(!this._correction)return;let t=Math.max(-999,Math.min(999,e.montant??this._correction.montant));this._correction={...this._correction,...e,montant:t}}_ajuster(e){this._correction&&this._majCorrection({montant:this._correction.montant+e})}_refusLocal(e){let t=w.parametres.tirelires;if(e.montant===0)return t.nul;let n=this._dispo(e.membreId);return n+e.montant<0?t.negatif(n):null}async _enregistrer(){let e=this._correction;if(!(!e||this._envoi||this._refusLocal(e))){this._envoi=!0,this._erreur=null;try{let t={membre_id:e.membreId,montant:e.montant},n=e.motif.trim();n&&(t.motif=n.slice(0,200)),await this.appel(`etoiles/corriger`,t),this._correction=null,this._journaux.has(e.membreId)&&this._lireJournal(e.membreId)}catch(e){let t=B(e,[`montant`,`motif`]);this._erreur=t.global??Object.values(t.champs)[0]??null}finally{this._envoi=!1}}}_poserJournal(e,t){let n=new Map(this._journaux);t===null?n.delete(e):n.set(e,t),this._journaux=n}async _lireJournal(e){let t=(this._lectures.get(e)??0)+1;this._lectures.set(e,t),Array.isArray(this._journaux.get(e))||this._poserJournal(e,`chargement`);let n=()=>this._journaux.has(e)&&this._lectures.get(e)===t;try{let t=await this.appel(`etoiles/journal`,{membre_id:e,limite:20});n()&&this._poserJournal(e,t?.mouvements??[])}catch{n()&&this._poserJournal(e,`erreur`)}}_basculerJournal(e){this._journaux.has(e)?this._poserJournal(e,null):this._lireJournal(e)}_formulaire(e,t){let n=w.parametres.tirelires,r=this._dispo(e.id),i=this._refusLocal(t);return y`<div class="correction-etoiles" data-correction=${e.id}>
      <span class="ligne-correction">
        <span id="kf-lbl-correction-${e.id}" class="etiquette-champ">${n.montant}</span>
        <button type="button" class="bouton-icone" aria-label=${n.moins} @click=${()=>this._ajuster(-1)}>
          −
        </button>
        <input
          type="number"
          class="champ nombre-option montant-correction"
          aria-labelledby="kf-lbl-correction-${e.id}"
          min=${-999}
          max=${999}
          step="1"
          .value=${I(String(t.montant))}
          @change=${e=>{let t=Number(e.target.value);this._majCorrection({montant:Number.isInteger(t)?t:0})}}
        />
        <button type="button" class="bouton-icone" aria-label=${n.plus} @click=${()=>this._ajuster(1)}>
          +
        </button>
        <output class="apercu-correction" aria-live="polite">${n.apercu(r,r+t.montant)}</output>
      </span>
      <label class="champ-fiche">
        <span>${n.motif}</span>
        <input
          class="champ motif-correction"
          maxlength=${200}
          placeholder=${n.motifExemple}
          .value=${I(t.motif)}
          @input=${e=>this._majCorrection({motif:e.target.value})}
        />
      </label>
      ${i&&t.montant!==0?y`<span class="erreur-champ" role="alert">${i}</span>`:x}
      ${this._erreur?y`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:x}
      <div class="boutons">
        <span class="espace"></span>
        <button type="button" class="bouton" @click=${()=>this._correction=null}>${n.annuler}</button>
        <button
          type="button"
          class="bouton primaire enregistrer-correction"
          ?disabled=${this._envoi||!this.ctx.actif||i!==null}
          @click=${()=>void this._enregistrer()}
        >
          ${n.enregistrer}
        </button>
      </div>
    </div>`}_journal(e){let t=w.parametres.tirelires,n=this._journaux.get(e.id);return n===void 0?x:n===`chargement`?y`<p class="aide journal-etoiles">${t.chargement}</p>`:n===`erreur`?y`<p class="erreur-champ journal-etoiles" role="alert">${t.erreurJournal}</p>`:n.length?y`<ol class="journal-etoiles" aria-label=${t.historiqueNom(e.prenom)}>
      ${n.map(e=>y`<li data-type=${e.type}>
          <span class="date-journal">${ct(e.le)}</span>
          <span class="texte-journal">${Ho(e)}</span>
          <span class="mention">${Uo(e,this.ctx.etat)}</span>
        </li>`)}
    </ol>`:y`<p class="aide journal-etoiles">${t.aucun}</p>`}_ligne(e){let t=w.parametres.tirelires,n=this.ctx.etat.etoiles.get(e.id),r=J(n),i=Fo(n),a=this._correction?.membreId===e.id?this._correction:null,o=this._journaux.has(e.id);return y`<div class="ligne-param ligne-tirelire" data-membre=${e.id}>
        <kf-avatar .membre=${e} .taille=${36}></kf-avatar>
        <span class="nom-param">${e.prenom}</span>
        <span class="chiffres-tirelire">
          <strong class="dispo-tirelire"
            ><span aria-hidden="true">${t.disponible(r)}</span
            ><span class="visuellement-cache">${t.disponibleLong(r)}</span></strong
          >
          ${i?y`<span class="mention">${t.reserve(i)}</span>`:x}
          <span class="mention">${t.semaine(Io(n,this.ctx.maintenant))}</span>
        </span>
        <button
          type="button"
          class="bouton petit corriger"
          aria-expanded=${a?`true`:`false`}
          aria-label=${t.corrigerNom(e.prenom)}
          ?disabled=${!this.ctx.actif}
          @click=${()=>this._corriger(e.id)}
        >
          ${t.corriger}
        </button>
        <button
          type="button"
          class="bouton petit historique"
          aria-expanded=${o?`true`:`false`}
          aria-label=${t.historiqueNom(e.prenom)}
          @click=${()=>this._basculerJournal(e.id)}
        >
          ${o?t.masquer:t.historique}
        </button>
      </div>
      ${a?this._formulaire(e,a):x} ${this._journal(e)}`}render(){let e=w.parametres.tirelires,{membres:t,etoiles:n}=this.ctx.etat,r=[...t.values()].filter(e=>e.role===`enfant`||n.has(e.id));if(!r.length)return x;let i=r.filter(e=>!e.archive),a=r.filter(e=>e.archive);return y`<section class="carte-param tirelires" aria-labelledby="kf-param-tirelires">
      <div class="tete-param"><h2 id="kf-param-tirelires">${e.titre}</h2></div>
      <p class="aide">${e.aide}</p>
      ${i.map(e=>this._ligne(e))}
      ${a.length?y`<details class="tirelires-archives">
            <summary>${e.archives(a.length)}</summary>
            ${a.map(e=>this._ligne(e))}
          </details>`:x}
    </section>`}}),E(`kf-param-groupes`,class extends k{static properties={ctx:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_archivage:{state:!0},_refus:{state:!0},_ouverts:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,this._envoi=!1}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.groupes.get(e);this._edition=e,this._form=t?{nom:t.nom,membres:[...t.membres]}:{nom:``,membres:[]}}async _executer(e,t=null){this._envoi=!0,this._global=null,this._refus=null,this._ouverts=null;try{return await e(),!0}catch(e){let n=B(e,[`nom`,`membres`]);return this._erreurs=n.champs,this._global=n.global,t&&T(e)===`conflict`&&(this._refus=t),!1}finally{this._envoi=!1}}demanderArchivage(e){this.ouvrir(e),this._archivage=!0}async _archiver(){let e=this._edition;e&&e!==`nouveau`&&(this._archivage=!1,await this._executer(()=>this.appel(`groupe/archiver`,{groupe_id:e,archive:!0}),`archiver`)?this.ouvrir(null):this._refus===`archiver`&&(this._ouverts=Un(this.ctx.etat,e).map(e=>e.titre)))}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;let r=t.nom.trim();if(!r){this._erreurs={nom:w.parametres.nomVide};return}let i;if(n===`nouveau`)i=await this._executer(()=>this.appel(`groupe/creer`,{nom:r,membres:t.membres}));else{let e=this.ctx.etat.groupes.get(n);if(!e)return;let a={};if(r!==e.nom&&(a.nom=r),e.regle_auto===null&&JSON.stringify(t.membres)!==JSON.stringify(e.membres)&&(a.membres=t.membres),!Object.keys(a).length){this.ouvrir(null);return}i=await this._executer(()=>this.appel(`groupe/modifier`,{groupe_id:n,...a}))}i&&this.ouvrir(null)}async _supprimer(){let e=this._edition;e&&(this._confirmation=!1,await this._executer(()=>this.appel(`groupe/supprimer`,{groupe_id:e}),`supprimer`)&&this.ouvrir(null))}_regle(e){let t=w.parametres.groupes.regles;return e.regle_auto?t[e.regle_auto]:t.libre}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return x;let n=w.parametres.groupes,r=t===`nouveau`?null:this.ctx.etat.groupes.get(t)??null,i=r?.regle_auto!=null;return y`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?y`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${Jn(this._ouverts)}
            ${this._refus===`supprimer`&&r&&!i?y`<span class="aide">${n.refusAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${()=>this._archivage=!0}>
                    ${w.parametres.archiver}
                  </button>`:x}
          </div>`:x}
      ${i?y`<p class="aide">${n.parDefaut}</p>`:x}
      <div class="champ-fiche">
        <label for="kf-groupe-nom">${n.nom}</label>
        <input
          id="kf-groupe-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom?`true`:`false`}
          .value=${I(e.nom)}
          @input=${e=>this._form={...this._form,nom:e.target.value}}
        />
        ${V(`kf-groupe-nom-erreur`,this._erreurs.nom)}
      </div>
      ${i?x:y`<fieldset class="champ-fiche cases">
            <legend class="etiquette-champ">${n.membres}</legend>
            ${$r(this.ctx.etat).map(t=>y`<label class="case-membre">
                <input
                  type="checkbox"
                  .checked=${e.membres.includes(t.id)}
                  @change=${e=>{let n=e.target.checked;this._form={...this._form,membres:n?[...this._form.membres,t.id]:this._form.membres.filter(e=>e!==t.id)}}}
                />
                <kf-avatar .membre=${t} .taille=${24}></kf-avatar>${t.prenom}
              </label>`)}
          </fieldset>`}
      ${r&&!i&&Vn(this.ctx.etat,r.id)?y`<p class="aide">${n.refusAide}</p>`:x}
      ${this._archivage?y`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${n.confirmerArchivage(r?.nom??``)}
            .libelle=${w.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._archiver()}
            .surAnnuler=${()=>this._archivage=!1}
          ></kf-confirmation-inline>`:this._confirmation?y`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.nom??``)}
            .libelle=${w.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:y`<div class="boutons">
            ${r&&!i?y`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._confirmation=!0}>
                  ${w.parametres.supprimer}
                </button>
                <button type="button" class="bouton archiver" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._archivage=!0}>
                  ${w.parametres.archiver}
                </button>`:x}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${w.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${w.parametres.enregistrer}</button>
          </div>`}
    </form>`}render(){let e=w.parametres.groupes,{etat:t}=this.ctx;return y`<section class="carte-param" aria-labelledby="kf-param-groupes">
      <div class="tete-param">
        <h2 id="kf-param-groupes">${e.titre}</h2>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${()=>this.ouvrir(`nouveau`)}>${e.creer}</button>
      </div>
      ${this._edition===`nouveau`?this._formulaire():x}
      ${ei(t).map(n=>y`<div class="ligne-param" data-groupe=${n.id}>
            <span class="nom-param">${n.nom}</span>
            <span class="avatars">
              ${n.membres.map(e=>{let n=t.membres.get(e);return n?y`<kf-avatar .membre=${n} .taille=${26}></kf-avatar>`:x})}
            </span>
            <span class="detail-param">${this._regle(n)}</span>
            <button
              type="button"
              class="bouton petit"
              aria-expanded=${this._edition===n.id?`true`:`false`}
              aria-label=${e.modifierNom(n.nom)}
              @click=${()=>this.ouvrir(n.id)}
            >
              ${w.parametres.modifier}
            </button>
          </div>
          ${this._edition===n.id?this._formulaire():x}`)}
    </section>`}}),E(`kf-choix-avatar`,class extends k{static properties={apercu:{attribute:!1},actuel:{attribute:!1},valeur:{attribute:!1},etiquette:{type:String}};surChoisir=()=>void 0;constructor(){super(),this.actuel=null,this.valeur={avatar:null,avatar_kawaii:null},this.etiquette=``}render(){let e=w.parametres.membres,{avatar:t}=this.valeur,n=Xt(this.valeur.avatar_kawaii)?.id??null,r=N(this.apercu.couleur),i={...this.apercu,avatar:null,avatar_kawaii:null};return y`<div class="choix-avatar" role="radiogroup" aria-labelledby=${this.etiquette||x}>
        <button
          type="button"
          role="radio"
          class="avatar-choix"
          data-choix="initiales"
          aria-checked=${!n&&t===null?`true`:`false`}
          @click=${()=>this.surChoisir({avatar:null,avatar_kawaii:null})}
        >
          <kf-avatar .membre=${i} .taille=${40}></kf-avatar>${e.initiales}
        </button>
        ${this.actuel?y`<button
              type="button"
              role="radio"
              class="avatar-choix"
              data-choix="actuel"
              aria-checked=${!n&&t===this.actuel?`true`:`false`}
              @click=${()=>this.surChoisir({avatar:this.actuel,avatar_kawaii:null})}
            >
              <kf-avatar .membre=${{...i,avatar:this.actuel}} .taille=${40}></kf-avatar>${e.avatarActuel}
            </button>`:x}
        <div class="grille-kawaii">
        ${qt.map(e=>{let i=n===e.id;return y`<button
            type="button"
            role="radio"
            class="kawaii-choix"
            data-kawaii=${e.id}
            aria-checked=${i?`true`:`false`}
            aria-label=${e.libelle}
            title=${e.libelle}
            style=${j({background:`color-mix(in srgb, ${r} 22%, var(--kf-surface))`,boxShadow:i?`0 0 0 3px ${r}`:`none`})}
            @click=${()=>this.surChoisir({avatar:t,avatar_kawaii:e.id})}
          >
            <img src=${Zt(e.id)??``} alt="" />
            ${i?y`<span class="coche-kawaii" aria-hidden="true" style=${j({background:r})}>✓</span>`:x}
          </button>`})}
        </div>
      </div>
      <span class="aide">${e.kawaiiAide}</span>`}});var Go=[`prenom`,`role`,`couleur`,`avatar`,`avatar_kawaii`,`person`,`utilisateur_id`];E(`kf-param-membres`,class extends k{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},personnes:{attribute:!1},destinataires:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_archivage:{state:!0},_refus:{state:!0},_ouverts:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this.utilisateurs=null,this.personnes=null,this.destinataires=null,this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,this._envoi=!1}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.membres.get(e);this._edition=e,this._form=t?{prenom:t.prenom,role:t.role,couleur:t.couleur,avatar:t.avatar,avatar_kawaii:t.avatar_kawaii??null,person:t.person,utilisateur_id:t.utilisateur_id}:{prenom:``,role:`enfant`,couleur:Kn[[...this.ctx.etat.membres.values()].length%Kn.length],avatar:null,avatar_kawaii:null,person:null,utilisateur_id:null}}async supprimerDirectement(e){this.ouvrir(e),await this._supprimer()}demanderArchivage(e){this.ouvrir(e),this._archivage=!0}async archiverDirectement(e){this.ouvrir(e),await this._archiver()}_maj(e){this._form&&={...this._form,...e}}async _executer(e,t=null){this._envoi=!0,this._global=null,this._refus=null,this._ouverts=null;try{return await e(),!0}catch(e){let n=B(e,Go);return this._erreurs=n.champs,this._global=n.global,t&&T(e)===`conflict`&&(this._refus=t),!1}finally{this._envoi=!1}}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;if(!t.prenom.trim()){this._erreurs={prenom:w.parametres.membres.prenomVide};return}if(t.person&&!Fn(t.person)){this._erreurs={person:w.parametres.membres.personneTexte};return}let r;if(n===`nouveau`){let e={prenom:t.prenom.trim(),role:t.role,couleur:t.couleur};t.person&&(e.person=t.person),t.avatar_kawaii&&(e.avatar_kawaii=t.avatar_kawaii),t.utilisateur_id&&t.role===`parent`&&(e.utilisateur_id=t.utilisateur_id),r=await this._executer(()=>this.appel(`membre/creer`,e))}else{let e=this.ctx.etat.membres.get(n);if(!e)return;let i=qn({...e,avatar_kawaii:e.avatar_kawaii??null},{...t,prenom:t.prenom.trim()});if(!Object.keys(i).length){this.ouvrir(null);return}r=await this._executer(()=>this.appel(`membre/modifier`,{membre_id:n,...i}))}r&&this.ouvrir(null)}async _supprimer(){let e=this._edition;e&&e!==`nouveau`&&(this._confirmation=!1,await this._executer(()=>this.appel(`membre/supprimer`,{membre_id:e}),`supprimer`)&&this.ouvrir(null))}async _archiver(){let e=this._edition;e&&e!==`nouveau`&&(this._archivage=!1,await this._executer(()=>this.appel(`membre/archiver`,{membre_id:e,archive:!0}),`archiver`)?this.ouvrir(null):this._refus===`archiver`&&(this._ouverts=Hn(this.ctx.etat,e).map(e=>e.titre)))}_champCompte(e,t){let n=this._form,r=w.parametres.membres;if(n.role===`enfant`)return y`<div class="champ-fiche">
        <span class="etiquette-champ">${r.compte}</span>
        <span class="aide">${r.enfantSansCompte}</span>
        ${n.utilisateur_id?y`<span class="ligne-lien"
              >${r.lieA(this.utilisateurs?.find(e=>e.id===n.utilisateur_id)?.nom??n.utilisateur_id)}
              <button type="button" class="bouton petit" ?disabled=${e} @click=${()=>this._maj({utilisateur_id:null})}>
                ${r.delier}
              </button></span
            >`:x}
      </div>`;let i=Ln(t,this.utilisateurs??[]);return y`<div class="champ-fiche">
      <label for="kf-membre-compte">${r.compte}</label>
      <select
        id="kf-membre-compte"
        class="champ"
        ?disabled=${e||this.utilisateurs===null}
        aria-invalid=${this._erreurs.utilisateur_id?`true`:`false`}
        aria-describedby=${this._erreurs.utilisateur_id?`kf-membre-compte-erreur`:x}
        .value=${I(n.utilisateur_id??``)}
        @change=${e=>this._maj({utilisateur_id:e.target.value||null})}
      >
        <option value="" ?selected=${!n.utilisateur_id}>${r.aucunCompte}</option>
        ${i.map(e=>y`<option value=${e.id} ?disabled=${e.raison!==null} ?selected=${e.id===n.utilisateur_id}>
            ${e.nom}${e.raison?` (${e.raison})`:``}
          </option>`)}
      </select>
      ${this.utilisateurs===null?y`<span class="aide">${w.parametres.chargement}</span>`:x}
      ${V(`kf-membre-compte-erreur`,this._erreurs.utilisateur_id)}
    </div>`}_champPersonne(e,t){let n=this._form,r=w.parametres.membres,i=this._erreurs.person;return this.personnes===null?y`<div class="champ-fiche">
        <label for="kf-membre-personne">${r.personne}</label>
        <input
          id="kf-membre-personne"
          class="champ mono"
          placeholder=${r.personneTexte}
          aria-invalid=${i?`true`:`false`}
          .value=${I(n.person??``)}
          @input=${e=>this._maj({person:e.target.value.trim()||null})}
        />
        ${V(`kf-membre-personne-erreur`,i)}
      </div>`:y`<div class="champ-fiche">
      <label for="kf-membre-personne">${r.personne}</label>
      <select
        id="kf-membre-personne"
        class="champ"
        aria-invalid=${i?`true`:`false`}
        .value=${I(n.person??``)}
        @change=${r=>{let i=r.target.value||null,a=this.personnes?.find(e=>e.entityId===i),o=e||n.role!==`parent`?null:Rn(a,t,this.utilisateurs??[]);this._maj(o?{person:i,utilisateur_id:o}:{person:i})}}
      >
        <option value="" ?selected=${!n.person}>${r.aucune}</option>
        ${this.personnes.map(e=>y`<option value=${e.entityId} ?selected=${e.entityId===n.person}>${e.nom} (${e.entityId})</option>`)}
      </select>
      ${V(`kf-membre-personne-erreur`,i)}
    </div>`}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return x;let n=w.parametres.membres,r=t===`nouveau`?null:this.ctx.etat.membres.get(t)??null,i=r!==null&&r.id===this.ctx.acteur.membreId,a=r?Bn(this.ctx.etat,r.id):!1,o={id:`apercu`,prenom:e.prenom||`?`,role:e.role,couleur:e.couleur,avatar:null,avatar_kawaii:null,person:null,utilisateur_id:null,archive:!1},s=this._refus===`supprimer`&&r!==null&&!i;return y`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?y`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${Jn(this._ouverts)}
            ${s?y`<span class="aide">${n.historiqueAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${()=>this._archivage=!0}>
                    ${w.parametres.archiver}
                  </button>`:x}
          </div>`:x}
      ${i?y`<p class="aide">${n.soiMeme}</p>`:x}
      <div class="champ-fiche">
        <label for="kf-membre-prenom">${n.prenom}</label>
        <input
          id="kf-membre-prenom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.prenom?`true`:`false`}
          aria-describedby=${this._erreurs.prenom?`kf-membre-prenom-erreur`:x}
          .value=${I(e.prenom)}
          @input=${e=>this._maj({prenom:e.target.value})}
        />
        ${V(`kf-membre-prenom-erreur`,this._erreurs.prenom)}
      </div>
      <div class="champ-fiche">
        <span id="kf-membre-lbl-role" class="etiquette-champ">${n.role}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-membre-lbl-role">
          ${[`parent`,`enfant`].map(t=>y`<button
              type="button"
              role="radio"
              data-valeur=${t}
              aria-checked=${e.role===t?`true`:`false`}
              ?disabled=${i&&t===`enfant`}
              @click=${()=>this._maj({role:t})}
            >
              ${t===`parent`?n.parent:n.enfant}
            </button>`)}
        </div>
        ${V(`kf-membre-role-erreur`,this._erreurs.role)}
      </div>
      ${Yn(`kf-membre-couleur`,e.couleur,e=>this._maj({couleur:e}),this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-membre-lbl-avatar" class="etiquette-champ">${n.avatar}</span>
        <kf-choix-avatar
          etiquette="kf-membre-lbl-avatar"
          .apercu=${o}
          .actuel=${r?.avatar??null}
          .valeur=${{avatar:e.avatar,avatar_kawaii:e.avatar_kawaii}}
          .surChoisir=${e=>this._maj(e)}
        ></kf-choix-avatar>
        ${V(`kf-membre-avatar-erreur`,this._erreurs.avatar_kawaii??this._erreurs.avatar)}
      </div>
      ${this._champPersonne(i,r)} ${this._champCompte(i,r)}
      ${a?y`<p class="aide">${n.historique}</p>`:x}
      ${this._archivage?y`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${n.confirmerArchivage(r?.prenom??``)}
            .libelle=${w.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._archiver()}
            .surAnnuler=${()=>this._archivage=!1}
          ></kf-confirmation-inline>`:this._confirmation?y`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.prenom??``)}
            .libelle=${w.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:y`<div class="boutons">
            ${r?y`<button type="button" class="bouton texte-erreur" ?disabled=${i||this._envoi||!this.ctx.actif} title=${i?n.soiMeme:``} @click=${()=>this._confirmation=!0}>
                  ${w.parametres.supprimer}
                </button>
                <button
                  type="button"
                  class="bouton archiver"
                  ?disabled=${i||this._envoi||!this.ctx.actif}
                  title=${i?n.soiArchiver:``}
                  @click=${()=>this._archivage=!0}
                >
                  ${w.parametres.archiver}
                </button>`:x}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${w.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${w.parametres.enregistrer}</button>
          </div>`}
    </form>`}_telephones(e){if(e.role!==`parent`||this.destinataires===null)return x;let t=this.destinataires.find(t=>t.membre_id===e.id)?.cibles.length??0,n=w.parametres.membres;return y`<span class="notif-membre">${t?n.telephones(t):n.aucunTelephone}</span>`}render(){let e=w.parametres.membres,t=$r(this.ctx.etat);return y`<section class="carte-param" aria-labelledby="kf-param-membres">
      <div class="tete-param">
        <h2 id="kf-param-membres">${e.titre}</h2>
        <span class="nombre">${t.length}</span>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this.ouvrir(`nouveau`)}>${e.ajouter}</button>
      </div>
      ${this._edition===`nouveau`?y`<div class="ligne-param ouverte"><strong>${e.nouveau}</strong></div>${this._formulaire()}`:x}
      ${t.map(t=>y`<div class="ligne-param" data-membre=${t.id}>
            <kf-avatar .membre=${t} .taille=${36}></kf-avatar>
            <span class="nom-param">${t.prenom}<span class="badge-role ${t.role}">${t.role===`parent`?e.parent:e.enfant}</span></span>
            <span class="detail-param ${t.person?`mono`:``}">${t.person??(t.role===`enfant`&&!t.utilisateur_id?e.sansCompte:``)}${this._telephones(t)}</span>
            <button
              type="button"
              class="bouton petit"
              aria-expanded=${this._edition===t.id?`true`:`false`}
              aria-label=${e.modifierNom(t.prenom)}
              @click=${()=>this.ouvrir(t.id)}
            >
              ${w.parametres.modifier}
            </button>
          </div>
          ${this._edition===t.id?this._formulaire():x}`)}
    </section>`}});function Ko(e){return`notifier_${e}`}function qo(e,t){return e.etat.reglages[Ko(t)]!==!1}E(`kf-param-notifications`,class extends k{static properties={ctx:{attribute:!1},destinataires:{attribute:!1},erreurDestinataires:{type:Boolean},_erreurs:{state:!0},_tests:{state:!0}};appel=()=>Promise.resolve();tester=()=>Promise.resolve({envoyees:[],erreurs:[]});constructor(){super(),this.destinataires=null,this.erreurDestinataires=!1,this._erreurs={},this._tests={}}async _envoyer(e,t,n){this._erreurs={...this._erreurs,[e]:void 0};try{await this.appel(t,n)}catch(t){this._erreurs={...this._erreurs,[e]:B(t,[]).global??``},this.requestUpdate()}}_basculerFamille(e){let t=Ko(e);this._envoyer(t,`reglages/modifier`,{[t]:!qo(this.ctx,e)})}_basculerParent(e,t){let n=new Set(e.notifications_coupees??[]);n.has(t)?n.delete(t):n.add(t),this._envoyer(e.id,`membre/modifier`,{membre_id:e.id,notifications_coupees:cr.filter(e=>n.has(e))})}async _tester(e){let t=w.parametres.notifications;if(this._tests[e.id]?.envoi)return;this._tests={...this._tests,[e.id]:{envoi:!0,message:null,erreur:!1}};let n;try{let r=await this.tester(e.id);n=r.erreurs.length?{envoi:!1,message:t.testErreur(r.erreurs.map(e=>`${e.service} (${e.message})`).join(`, `)),erreur:!0}:{envoi:!1,message:t.testEnvoye(r.envoyees.length),erreur:!1}}catch(e){n={envoi:!1,message:B(e,[]).global,erreur:!0}}this._tests={...this._tests,[e.id]:n}}_famille(){let e=w.parametres.notifications;return cr.map(t=>{let n=qo(this.ctx,t),{libelle:r,aide:i}=e.types[t],a=this._erreurs[Ko(t)];return y`<div class="ligne-option" data-notifier=${t}>
        <span class="texte-option"><strong>${r}</strong><span class="aide">${i}</span></span>
        <button
          type="button"
          role="switch"
          class="interrupteur"
          aria-checked=${n?`true`:`false`}
          aria-label=${r}
          ?disabled=${!this.ctx.actif}
          @click=${()=>this._basculerFamille(t)}
        >
          <span></span>
        </button>
        ${a?y`<span class="erreur-champ">${a}</span>`:x}
      </div>`})}_telephones(e){let t=w.parametres.notifications;if(this.erreurDestinataires)return y`<span class="aide">${t.erreurLecture}</span>`;if(this.destinataires===null)return y`<span class="aide">${t.chargement}</span>`;let n=this.destinataires.find(t=>t.membre_id===e.id)?.cibles??[];return n.length?y`<span class="aide telephones" title=${n.map(e=>e.lien?e.service:`${e.service} (${t.sansLien})`).join(`
`)}>${t.telephones(n.length)}</span>`:y`<span class="aide aucun-telephone">${t.aucunTelephone}</span>`}_parent(e){let t=w.parametres.notifications,n=new Set(e.notifications_coupees??[]),r=this.destinataires?.find(t=>t.membre_id===e.id)?.cibles??[],i=this._tests[e.id],a=this._erreurs[e.id];return y`<div class="ligne-notif-parent" data-parent=${e.id}>
      <div class="tete-notif-parent">
        <kf-avatar .membre=${e} .taille=${32}></kf-avatar>
        <span class="texte-option"><strong>${e.prenom}</strong>${this._telephones(e)}</span>
        <button
          type="button"
          class="bouton petit tester"
          aria-label=${t.testerDe(e.prenom)}
          ?disabled=${!this.ctx.actif||!r.length||!!i?.envoi}
          @click=${()=>void this._tester(e)}
        >
          ${i?.envoi?t.envoi:t.tester}
        </button>
      </div>
      <div class="cases-notif" role="group" aria-label=${t.choixDe(e.prenom)}>
        ${cr.map(r=>{let i=qo(this.ctx,r),a=t.types[r].court;return y`<button
            type="button"
            role="checkbox"
            class="case-ecran case-notif"
            data-type=${r}
            aria-checked=${n.has(r)?`false`:`true`}
            aria-label=${t.caseDe(t.types[r].libelle,e.prenom)}
            title=${i?t.types[r].libelle:t.coupeFamille}
            ?disabled=${!this.ctx.actif||!i}
            @click=${()=>this._basculerParent(e,r)}
          >
            <span class="boite" aria-hidden="true"></span>
            <span>${a}</span>
            ${i?x:y`<span class="aide">${t.coupeFamille}</span>`}
          </button>`})}
      </div>
      ${i?.message?y`<span class=${i.erreur?`erreur-champ resultat-test`:`aide resultat-test`} role="status"
            >${i.message}</span
          >`:x}
      ${a?y`<span class="erreur-champ">${a}</span>`:x}
    </div>`}render(){let e=w.parametres.notifications,t=[...this.ctx.etat.membres.values()].filter(e=>e.role===`parent`&&!e.archive);return y`<section class="carte-param notifications-parents" aria-labelledby="kf-param-notifications">
      <div class="tete-param">
        <h2 id="kf-param-notifications">${e.titre}</h2>
        <span class="espace"></span>
        <span class="mention">${e.companion}</span>
      </div>
      <span class="etiquette-champ">${e.famille}</span>
      ${this._famille()}
      <span class="etiquette-champ">${e.parents}</span>
      ${t.length?t.map(e=>this._parent(e)):y`<span class="aide">${e.aucunParent}</span>`}
    </section>`}});var Jo={limite_en_cours:[1,20],archiver_fait_apres_jours:[1,365],prix_envie:[1,20]};E(`kf-param-options`,class extends k{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},erreurComptes:{type:Boolean},_ecranDemande:{state:!0},_erreurEcrans:{state:!0},_erreurs:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();lireComptes=()=>Promise.resolve(this.utilisateurs);constructor(){super(),this.utilisateurs=null,this.erreurComptes=!1,this._ecranDemande=null,this._erreurEcrans=null,this._erreurs={},this._envoi=!1}demanderEcran(e,t){this._ecranDemande={id:e,ajout:t}}async _reglage(e,t){this._erreurs={...this._erreurs,[t]:void 0};try{await this.appel(`reglages/modifier`,e)}catch(e){this._erreurs={...this._erreurs,[t]:B(e,[]).global??``},this.requestUpdate()}}_nombre(e,t){let n=t.target,r=Number(n.value),[i,a]=Jo[e],o=this.ctx.etat.reglages[e];!Number.isInteger(r)||r<i||r>a?(this._erreurs={...this._erreurs,[e]:w.parametres.options.borne(i,a)},n.value=String(o)):r!==o&&this._reglage({[e]:r},e)}async _confirmerEcran(){let e=this._ecranDemande;if(e&&!this._envoi){this._envoi=!0,this._erreurEcrans=null;try{let t=await this.lireComptes();if(!t){this._erreurEcrans=w.parametres.erreurComptes;return}let n=t.filter(e=>e.ecran).map(e=>e.id);if(n.includes(e.id)===e.ajout){this._ecranDemande=null;return}let r=e.ajout?[...n,e.id]:n.filter(t=>t!==e.id);await this.appel(`ecrans/modifier`,{ecrans_partages:r}),this._ecranDemande=null}catch(e){this._erreurEcrans=B(e,[]).global}finally{this._envoi=!1}}}_texteRetrait(e,t){let n=w.parametres.options;if(e?.membre_id){let r=this.ctx.etat.membres.get(e.membre_id)?.prenom??e.membre_id;return{texte:n.confirmerRetraitLie(t,r),danger:!0}}return e?.admin?{texte:n.confirmerRetraitAdmin(t),danger:!0}:{texte:n.confirmerRetrait(t),danger:!1}}_interrupteur(e,t,n,r=x){let i=this.ctx.etat.reglages[e];return y`<div class="ligne-option" data-reglage=${e}>
      <span class="texte-option"><strong>${t}</strong><span class="aide">${n}</span>${r}</span>
      <button
        type="button"
        role="switch"
        class="interrupteur"
        aria-checked=${i?`true`:`false`}
        aria-label=${t}
        ?disabled=${!this.ctx.actif}
        @click=${()=>void this._reglage({[e]:!i},e)}
      >
        <span></span>
      </button>
      ${this._erreurs[e]?y`<span class="erreur-champ">${this._erreurs[e]}</span>`:x}
    </div>`}_champNombre(e,t,n,r){let[i,a]=Jo[e];return y`<span class="ligne-nombre"
        ><input
          type="number"
          class="champ nombre-option"
          data-reglage=${e}
          min=${i}
          max=${a}
          step="1"
          aria-label=${t}
          aria-invalid=${this._erreurs[e]?`true`:`false`}
          ?disabled=${!r||!this.ctx.actif}
          .value=${String(this.ctx.etat.reglages[e])}
          @change=${t=>this._nombre(e,t)}
          @keydown=${e=>e.key===`Enter`&&e.target.blur()}
        />
        ${n}</span
      >${this._erreurs[e]?y`<span class="erreur-champ">${this._erreurs[e]}</span>`:x}`}_ecrans(){let e=w.parametres.options,t=(this.utilisateurs??[]).filter(e=>e.eligible_ecran||e.ecran),n=this._ecranDemande,r=n?this.utilisateurs?.find(e=>e.id===n.id):void 0,i=n?r?.nom??n.id:``,a=this._texteRetrait(r,i),o=this.erreurComptes&&this._erreurEcrans===w.parametres.erreurComptes?null:this._erreurEcrans;return y`<section class="carte-param ecrans" aria-labelledby="kf-param-ecrans">
      <div class="tete-param"><h2 id="kf-param-ecrans">${e.ecrans}</h2></div>
      ${this.erreurComptes?y`<div class="bandeau erreur" role="alert">${w.parametres.erreurComptes}</div>`:x}
      ${o?y`<div class="bandeau erreur" role="alert">${o}</div>`:x}
      <span id="kf-lbl-ecrans" class="etiquette-champ">${e.comptesDeclares}</span>
      <div class="liste-ecrans" role="group" aria-labelledby="kf-lbl-ecrans">
        ${this.utilisateurs===null&&!this.erreurComptes?y`<span class="aide">${w.parametres.chargement}</span>`:t.length?t.map(t=>{let n=t.ecran&&!t.eligible_ecran;return y`<button
                  type="button"
                  role="checkbox"
                  class="case-ecran ${n?`non-conforme`:``}"
                  data-compte=${t.id}
                  aria-checked=${t.ecran?`true`:`false`}
                  ?disabled=${!this.ctx.actif||this._envoi}
                  @click=${()=>this._ecranDemande={id:t.id,ajout:!t.ecran}}
                >
                  <span class="boite" aria-hidden="true"></span>
                  <span class="nom-param">${t.nom}</span>
                  <span class="aide"
                    >${n?e.nonConforme(t.raisons.map(t=>e.raisons[t]??t).join(`, `)):t.ecran?e.compteEcran:e.compteLecteur}</span
                  >
                </button>`}):y`<span class="aide">${e.aucunCompte}</span>`}
      </div>
      ${n?y`<kf-confirmation-inline
            .texte=${n.ajout?e.confirmerAjout(i):a.texte}
            .libelle=${e.confirmer}
            .danger=${!n.ajout&&a.danger}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._confirmerEcran()}
            .surAnnuler=${()=>this._ecranDemande=null}
          ></kf-confirmation-inline>`:x}
      <dl class="explication-ecran">
        <dt>${e.droits}</dt>
        <dd>${e.droitsTexte}</dd>
        <dt>${e.quiAgit}</dt>
        <dd>${e.quiAgitTexte}</dd>
      </dl>
      <p class="aide">${e.rappel}</p>
    </section>`}_prixEnvie(){let e=w.parametres.options,t=this.ctx.etat.reglages.prix_envie,[n,r]=Jo.prix_envie,i=e=>{e<n||e>r||e===t||this._reglage({prix_envie:e},`prix_envie`)};return y`<span class="prix-envie-param" role="group" aria-labelledby="kf-lbl-prix-envie">
      <span id="kf-lbl-prix-envie" class="etiquette-champ">${e.prixEnvie}</span>
      <span class="stepper-prix">
        <button
          type="button"
          class="bouton-icone"
          aria-label=${e.moinsCher}
          ?disabled=${!this.ctx.actif||t<=n}
          @click=${()=>i(t-1)}
        >
          −
        </button>
        <output class="valeur-prix" aria-live="polite">${e.prixEtoiles(t)}</output>
        <button
          type="button"
          class="bouton-icone"
          aria-label=${e.plusCher}
          ?disabled=${!this.ctx.actif||t>=r}
          @click=${()=>i(t+1)}
        >
          +
        </button>
      </span>
      <span class="aide">${e.prixEnvieAide}</span>
      ${this._erreurs.prix_envie?y`<span class="erreur-champ">${this._erreurs.prix_envie}</span>`:x}
    </span>`}render(){let e=w.parametres.options,t=this.ctx.etat.reglages;return y`${this._ecrans()}
      <section class="carte-param options" aria-labelledby="kf-param-options">
        <div class="tete-param"><h2 id="kf-param-options">${e.titre}</h2></div>
        ${this._interrupteur(`boite_a_idees`,e.boite,e.boiteAide)}
        ${this._interrupteur(`enfants_creent_directement`,e.enfantsCreent,e.enfantsCreentAide)}
        ${this._interrupteur(`archiver_fait`,e.faitsVisibles,t.archiver_fait?e.faitsVisiblesAide:e.faitsTousVisibles,this._champNombre(`archiver_fait_apres_jours`,e.faitsVisibles,e.jours,t.archiver_fait))}
        ${this._interrupteur(`limite_en_cours_active`,e.limite,e.limiteAide,this._champNombre(`limite_en_cours`,e.limite,e.parEnfant,t.limite_en_cours_active))}
        ${this._interrupteur(`etoiles_actives`,e.etoiles,e.etoilesAide,t.etoiles_actives?this._prixEnvie():x)}
      </section>`}});var Yo=[`obligatoire`,`coup_de_main`],Xo=[`nom`,`icone`,`couleur`,`nature_par_defaut`,`archive`];E(`kf-param-projets`,class extends k{static properties={ctx:{attribute:!1},etats:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_envoi:{state:!0},_icones:{state:!0},_refusSuppression:{state:!0},_erreurLigne:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this.etats=null,this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._envoi=!1,this._icones=!1,this._refusSuppression=!1,this._erreurLigne=null}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._icones=!1,this._refusSuppression=!1,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.projets.get(e);this._edition=e,this._form=t?{nom:t.nom,icone:t.icone,couleur:t.couleur,nature_par_defaut:t.nature_par_defaut}:{nom:``,icone:`mdi:folder`,couleur:Kn[this.ctx.etat.projets.size%Kn.length],nature_par_defaut:`coup_de_main`}}async _executer(e){this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){let t=B(e,Xo);return this._erreurs=t.champs,this._global=t.global,!1}finally{this._envoi=!1}}async _natureLigne(e,t){if(e.nature_par_defaut!==t){this._erreurLigne=null;try{await this.appel(`projet/modifier`,{projet_id:e.id,nature_par_defaut:t})}catch(e){this._erreurLigne=B(e,[]).global}}}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;let r=t.nom.trim();if(!r){this._erreurs={nom:w.parametres.nomVide};return}let i;if(n===`nouveau`)i=await this._executer(()=>this.appel(`projet/creer`,{...t,nom:r}));else{let e=this.ctx.etat.projets.get(n);if(!e)return;let a=qn(e,{...t,nom:r});if(!Object.keys(a).length){this.ouvrir(null);return}i=await this._executer(()=>this.appel(`projet/modifier`,{projet_id:n,...a}))}i&&this.ouvrir(null)}async _archiver(e){await this._executer(()=>this.appel(`projet/modifier`,{projet_id:e.id,archive:!e.archive})),this._refusSuppression=!1}async _supprimer(){let e=this._edition;e&&(this._confirmation=!1,await this._executer(()=>this.appel(`projet/supprimer`,{projet_id:e}))?this.ouvrir(null):this._refusSuppression=!0)}_natures(e){return y`<div class="segment-fiche petit" role="radiogroup" aria-label=${w.parametres.projets.natureLibelle(e.nom)}>
      ${Yo.map(t=>y`<button
          type="button"
          role="radio"
          data-valeur=${t}
          aria-checked=${e.nature_par_defaut===t?`true`:`false`}
          ?disabled=${!this.ctx.actif}
          @click=${()=>void this._natureLigne(e,t)}
        >
          ${t===`coup_de_main`?w.natures.coupDeMainEtoile:w.natures.obligatoire}
        </button>`)}
    </div>`}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return x;let n=w.parametres.projets,r=t===`nouveau`?null:this.ctx.etat.projets.get(t)??null;return y`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?y`<div class="bandeau erreur" role="alert">
            ${this._global}
            ${this._refusSuppression&&r&&!r.archive?y`<button type="button" class="bouton petit" @click=${()=>void this._archiver(r)}>${n.archiverPlutot}</button>`:x}
          </div>`:x}
      <div class="champ-fiche">
        <label for="kf-projet-nom">${n.nom}</label>
        <input
          id="kf-projet-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom?`true`:`false`}
          .value=${I(e.nom)}
          @input=${e=>this._form={...this._form,nom:e.target.value}}
        />
        ${V(`kf-projet-nom-erreur`,this._erreurs.nom)}
      </div>
      <div class="champ-fiche">
        <span class="etiquette-champ">${n.icone}</span>
        <div class="ligne-icone">
          <span class="icone-projet-param" style=${j({color:N(e.couleur)})}
            ><kf-icone .icone=${e.icone}></kf-icone></span
          ><code class="mono">${e.icone}</code>
          <button type="button" class="bouton petit" aria-expanded=${this._icones?`true`:`false`} @click=${()=>this._icones=!this._icones}>
            ${w.fiche.chercherIcone}
          </button>
        </div>
        ${this._icones?y`<kf-recherche-icone
              .valeur=${e.icone}
              .surChoisir=${e=>{this._form={...this._form,icone:e},this._icones=!1}}
            ></kf-recherche-icone>`:x}
        ${V(`kf-projet-icone-erreur`,this._erreurs.icone)}
      </div>
      ${Yn(`kf-projet-couleur`,e.couleur,e=>this._form={...this._form,couleur:e},this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-projet-lbl-nature" class="etiquette-champ">${n.natureParDefaut}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-projet-lbl-nature">
          ${Yo.map(t=>y`<button
              type="button"
              role="radio"
              data-valeur=${t}
              aria-checked=${e.nature_par_defaut===t?`true`:`false`}
              @click=${()=>this._form={...this._form,nature_par_defaut:t}}
            >
              ${t===`coup_de_main`?w.natures.coupDeMainEtoile:w.natures.obligatoire}
            </button>`)}
        </div>
      </div>
      ${this._confirmation?y`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.nom??``)}
            .libelle=${w.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:y`<div class="boutons">
            ${r?y`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._confirmation=!0}>
                    ${w.parametres.supprimer}
                  </button>
                  <button type="button" class="bouton" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>void this._archiver(r)}>
                    ${r.archive?n.desarchiver:n.archiver}
                  </button>`:x}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${w.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${w.parametres.enregistrer}</button>
          </div>`}
    </form>`}_entite(e){let t=Wn(this.etats,e);return t?y`<span class="entite-todo mono" title=${w.parametres.projets.entite(t)}>${t}</span>`:x}render(){let e=w.parametres.projets,{etat:t}=this.ctx;return y`<section class="carte-param" aria-labelledby="kf-param-projets">
      <div class="tete-param">
        <h2 id="kf-param-projets">${e.titre}</h2>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${()=>this.ouvrir(`nouveau`)}>${e.nouveau}</button>
      </div>
      ${this._erreurLigne?y`<div class="bandeau erreur" role="alert">${this._erreurLigne}</div>`:x}
      ${this._edition===`nouveau`?this._formulaire():x}
      ${[...t.projets.values()].map(n=>y`<div class="ligne-param ligne-projet-param" data-projet=${n.id}>
            <span class="pastille grande" style=${j({background:N(n.couleur)})}></span>
            <span class="icone-projet-param" style=${j({color:N(n.couleur)})}><kf-icone .icone=${n.icone}></kf-icone></span>
            <span class="nom-param"
              >${n.nom}<span class="detail-param">${e.ouverts(Gn(t,n.id))}</span>
              ${n.archive?y`<span class="mention">${e.archive}</span>`:x}</span
            >
            ${this._entite(n.id)}
            <span class="nature-ligne"><span class="etiquette-filtre">${e.natureParDefaut}</span>${this._natures(n)}</span>
            <button
              type="button"
              class="bouton petit"
              aria-expanded=${this._edition===n.id?`true`:`false`}
              aria-label=${e.modifierNom(n.nom)}
              @click=${()=>this.ouvrir(n.id)}
            >
              ${w.parametres.modifier}
            </button>
          </div>
          ${this._edition===n.id?this._formulaire():x}`)}
      <p class="aide">${e.note}</p>
    </section>`}}),E(`kf-param-recurrences`,class extends k{static properties={ctx:{attribute:!1},_confirmation:{state:!0},_erreur:{state:!0},_envoi:{state:!0},_reprise:{state:!0}};appel=()=>Promise.resolve();ouvrirCarte=()=>void 0;lireApercu=()=>Promise.reject(/* @__PURE__ */ Error(`aperçu indisponible`));_prochaines=/* @__PURE__ */ new Map;constructor(){super(),this._confirmation=null,this._erreur=null,this._envoi=null,this._reprise=null}willUpdate(e){super.willUpdate(e);let t=this._reprise;if(t&&this._envoi!==t.id){let e=this.ctx.etat.recurrences.get(t.id);(!e||e.active)&&(this._reprise=null)}}updated(e){super.updated(e);for(let e of this.ctx.etat.recurrences.values())$a(e)&&this._prochaines.get(e.id)?.version!==e.version&&this._lireProchaine(e)}async _lireProchaine(e){let{id:t,version:n}=e;this._prochaines.set(t,{version:n,apercu:null});let r=null;try{r=await this.lireApercu({recurrence_id:t,nombre:1})}catch{}this._prochaines.get(t)?.version===n&&r&&(this._prochaines.set(t,{version:n,apercu:r}),this.requestUpdate())}_prochaine(e){let t=w.recurrence,n=this._prochaines.get(e.id),r=n?.version===e.version?n.apercu?.prochaines[0]:void 0;return`${r?t.prochaine(K(r.date),Xa(r,this.ctx.etat)):t.prochaine(K(e.attendue_le),``)} ${t.apparaitCeJourLa}`}_derniereCarte(e){for(let t of this.ctx.etat.tickets.values())if(t.recurrence_id===e.id&&t.occurrence===e.derniere_occurrence&&!t.archive_le)return t}async _envoyer(e,t,n={}){this._envoi=e.id,this._erreur=null;try{await this.appel(t,{recurrence_id:e.id,version:e.version,...n}),this._confirmation=null}catch(e){this._erreur=B(e,[]).global}finally{this._envoi=null}}_focaliser(e){this.updateComplete.then(()=>this.querySelector(e)?.focus())}ouvrirReprise(e){let t=this.ctx.etat.recurrences.get(e);t&&!t.active&&t.terminee_le&&(this._ouvrirReprise(t),this.updateComplete.then(()=>this.querySelector(`[data-regle="${e}"]`)?.scrollIntoView?.({block:`nearest`})))}_ouvrirReprise(e){this._erreur=null,this._confirmation=null,this._reprise={id:e.id,base:e,brouillon:Aa(e),erreurFin:null,erreur:null},this._focaliser(`[data-regle="${e.id}"] .reprise-fin [role=radio][aria-checked=true]`)}_fermerReprise(e){this._reprise=null,this._focaliser(`[data-regle="${e.id}"] button.reprendre`)}_majReprise(e){let t=this._reprise;t&&(this._reprise={...t,brouillon:{...t.brouillon,...e},erreurFin:null})}async _reprendre(e){let t=this._reprise;if(!t||t.id!==e.id||this._envoi!==null)return;let n=Ma(t.brouillon);if(n){this._reprise={...t,erreurFin:n,erreur:null},this._focaliser(`[data-regle="${e.id}"] .reprise-fin [data-champ=reprise-fin]`);return}this._envoi=e.id,this._reprise={...t,erreurFin:null,erreur:null};let r=t.base;try{ja(r,t.brouillon)&&(r=(await this.appel(`recurrence/modifier`,{recurrence_id:e.id,version:r.version,fin:Oa(t.brouillon)}))?.recurrence??this.ctx.etat.recurrences.get(e.id)??r,this._reprise?.id===e.id&&(this._reprise={...this._reprise,base:r})),await this.appel(`recurrence/activer`,{recurrence_id:e.id,version:r.version,active:!0}),this._reprise=null,this._focaliser(`[data-regle="${e.id}"] .boutons-regle button`)}catch(t){let n=this._reprise;if(n?.id!==e.id)return;if(T(t)===`version_conflict`){let t=this.ctx.etat.recurrences.get(e.id)??r;this._reprise={...n,base:t,erreur:w.recurrence.repriseConflitVersion}}else{let{champs:e,global:r}=B(t,[`fin`]);this._reprise={...n,erreurFin:e.fin??null,erreur:r}}}finally{this._envoi=null}}_editeurFin(e,t){let n=w.recurrence,r=t.brouillon,i=e.id,a=this._envoi!==null||!this.ctx.actif,o=`kf-reprise-erreur-${i}`,s=`kf-reprise-aide-${i}`,c=t.erreurFin?`true`:`false`,l=t.erreurFin?o:x;return y`<form
      class="reprise-fin"
      aria-label=${n.reprendreRegle(e.modele.titre)}
      novalidate
      @submit=${t=>{t.preventDefault(),this._reprendre(e)}}
      @keydown=${t=>{t.key===`Escape`&&this._envoi!==i&&(t.preventDefault(),t.stopPropagation(),this._fermerReprise(e))}}
    >
      <p class="aide" id=${s}>${n.repriseAide}</p>
      <div class="champ-fiche">
        <span id=${`kf-reprise-lbl-${i}`} class="etiquette-champ">${n.sarrete}</span>
        <div
          class="segment-fiche fins"
          role="radiogroup"
          aria-labelledby=${`kf-reprise-lbl-${i}`}
          aria-describedby=${s}
        >
          ${_a.map(e=>y`<button
              type="button"
              role="radio"
              data-valeur=${e}
              aria-checked=${e===r.fin?`true`:`false`}
              ?disabled=${a}
              @click=${()=>this._majReprise({fin:e})}
            >
              ${n.fins[e]}
            </button>`)}
        </div>
        ${r.fin===`le`?y`<input
              class="champ court"
              type="date"
              data-champ="reprise-fin"
              aria-label=${n.dateFin}
              min=${e.debut}
              aria-invalid=${c}
              aria-describedby=${l}
              .value=${I(r.finDate)}
              @input=${e=>this._majReprise({finDate:e.target.value})}
            />`:x}
        ${r.fin===`apres`?y`<div class="ligne-intervalle">
              <input
                class="champ court"
                type="number"
                inputmode="numeric"
                data-champ="reprise-fin"
                min="1"
                max=${999}
                aria-label=${n.nombreFois}
                aria-invalid=${c}
                aria-describedby=${l}
                .value=${I(String(r.finNombre))}
                @input=${e=>this._majReprise({finNombre:Number(e.target.value)})}
              />
              <span>${n.fois}</span>
            </div>`:x}
        ${t.erreurFin?y`<span class="erreur-champ" id=${o}>${t.erreurFin}</span>`:x}
      </div>
      ${t.erreur?y`<div class="bandeau erreur" role="alert">${t.erreur}</div>`:x}
      <div class="boutons-regle">
        <button type="submit" class="bouton petit primaire valider-reprise" ?disabled=${a}>
          ${n.reprendreCourt}
        </button>
        <button
          type="button"
          class="bouton petit annuler-reprise"
          ?disabled=${this._envoi===i}
          @click=${()=>this._fermerReprise(e)}
        >
          ${n.annuler}
        </button>
      </div>
    </form>`}_etat(e){let t=w.recurrence.etats;return e.active?t.active:e.terminee_le?t.terminee(ct(e.terminee_le)):t.arretee}_picto(e){let t=e.modele.picto,n=P(t);return!t||!n?y`<span class="picto-regle" aria-hidden="true">${io}</span>`:y`<span class="picto-regle" aria-hidden="true"
      >${n===`emoji`?t:y`<kf-icone .icone=${t} .repli=${t.slice(4)}></kf-icone>`}</span
    >`}_boutons(e){let t=w.recurrence,n=this._envoi!==null||!this.ctx.actif;return this._confirmation===e.id?y`<kf-confirmation-inline
        .texte=${t.confirmerSupprimerRegle}
        .libelle=${t.boutonSupprimerRegle}
        .danger=${!0}
        .occupe=${this._envoi===e.id}
        .surConfirmer=${()=>void this._envoyer(e,`recurrence/supprimer`)}
        .surAnnuler=${()=>this._confirmation=null}
      ></kf-confirmation-inline>`:!e.active&&this._reprise?.id===e.id?this._editeurFin(e,this._reprise):y`<div class="boutons-regle">
      ${e.active?y`<button
            type="button"
            class="bouton petit arreter"
            ?disabled=${n}
            @click=${()=>void this._envoyer(e,`recurrence/activer`,{active:!1})}
          >
            ${t.arreterCourt}
          </button>`:y`<button
            type="button"
            class="bouton petit reprendre"
            ?disabled=${n}
            @click=${()=>e.terminee_le?this._ouvrirReprise(e):void this._envoyer(e,`recurrence/activer`,{active:!0})}
          >
            ${t.reprendreCourt}
          </button>`}
      <button
        type="button"
        class="bouton petit texte-erreur supprimer"
        ?disabled=${n}
        @click=${()=>this._confirmation=e.id}
      >
        ${t.supprimer}
      </button>
    </div>`}_ligne(e){let t=w.recurrence,{etat:n}=this.ctx,r=e.active?ro(e,n):void 0,i=!r&&$a(e),a=i?this._derniereCarte(e):void 0,o=this._etat(e);return y`<li class="ligne-param ligne-regle ${e.active?``:`archive-grise`}" data-regle=${e.id}>
      ${this._picto(e)}
      <div class="texte-regle">
        <span class="nom-param">${e.modele.titre}
          <span class="badge-etat ${e.active?`active`:e.terminee_le?`terminee`:`arretee`}"
            >${o}</span
          ></span
        >
        <span class="aide resume-regle">${Ya(e,n)}</span>
        ${r?y`<button
              type="button"
              class="lien ouvrir-carte"
              aria-label=${t.ouvrirCarteDe(e.modele.titre)}
              @click=${()=>this.ouvrirCarte(r.id)}
            >
              ${t.ouvrirCarte}
            </button>`:x}
        ${i?y`<span class="aide prochaine-regle">${this._prochaine(e)}</span>`:x}
        ${a?y`<button
              type="button"
              class="lien ouvrir-carte ouvrir-derniere-carte"
              aria-label=${t.ouvrirDerniereCarteDe(e.modele.titre)}
              @click=${()=>this.ouvrirCarte(a.id)}
            >
              ${t.ouvrirDerniereCarte}
            </button>`:x}
      </div>
      ${this._boutons(e)}
    </li>`}render(){let e=w.recurrence,t=[...this.ctx.etat.recurrences.values()].sort((e,t)=>Number(t.active)-Number(e.active)||e.modele.titre.localeCompare(t.modele.titre,`fr`));return y`<section class="carte-param recurrences" aria-labelledby="kf-param-recurrences">
      <div class="tete-param">
        <h2 id="kf-param-recurrences">${e.titreParametres}</h2>
        ${t.length?y`<span class="nombre">${t.length}</span>`:x}
      </div>
      ${this._erreur?y`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:x}
      ${t.length?y`<ul class="liste-regles">
            ${t.map(e=>this._ligne(e))}
          </ul>`:y`<p class="aide">${e.aucune}</p>`}
    </section>`}});function Zo(e,t){let n=0;for(let r of t)e>r&&(n+=1);return n}var Qo=class{_lignes;_surChange;_surLacher;_de=-1;_milieux=[];_vers=-1;_pointeur=null;_poignee=null;constructor(e,t,n){this._lignes=e,this._surChange=t,this._surLacher=n}commencer(e,t){if(e.button!==0||this._pointeur!==null)return;let n=this._lignes();this._de=t,this._vers=t,this._milieux=n.filter((e,n)=>n!==t).map(e=>{let t=e.getBoundingClientRect();return t.top+t.height/2}),this._pointeur=e.pointerId,this._poignee=e.currentTarget;try{this._poignee.setPointerCapture?.(e.pointerId)}catch{}this._poignee.addEventListener(`pointermove`,this._bouger),this._poignee.addEventListener(`pointerup`,this._lacher),this._poignee.addEventListener(`pointercancel`,this._annuler),this._poignee.addEventListener(`keydown`,this._echap),e.preventDefault(),this._surChange({de:this._de,vers:this._vers})}_bouger=e=>{if(e.pointerId!==this._pointeur)return;let t=Zo(e.clientY,this._milieux);t!==this._vers&&(this._vers=t,this._surChange({de:this._de,vers:t}))};_lacher=e=>{if(e.pointerId!==this._pointeur)return;let{_de:t,_vers:n}=this;this._finir(),t!==n&&this._surLacher(t,n)};_annuler=()=>{this._finir()};_echap=e=>{e.key===`Escape`&&this._finir()};_finir(){let e=this._poignee;e&&(e.removeEventListener(`pointermove`,this._bouger),e.removeEventListener(`pointerup`,this._lacher),e.removeEventListener(`pointercancel`,this._annuler),e.removeEventListener(`keydown`,this._echap)),this._poignee=null,this._pointeur=null,this._de=-1,this._vers=-1,this._surChange(null)}},$o=`nouveau`;E(`kf-param-modeles`,class extends k{static properties={ctx:{attribute:!1},etats:{attribute:!1},ouvrirInitial:{attribute:!1},_ouvert:{state:!0},_initial:{state:!0},_dernier:{state:!0},_glisse:{state:!0},_ordre:{state:!0},_annonce:{state:!0},_archivesOuverts:{state:!0},_quitterVers:{state:!0},_erreur:{state:!0}};appel=()=>Promise.resolve();surRetour=()=>void 0;_glisser=new Qo(()=>[...this.querySelectorAll(`.liste-param-modeles > li`)],e=>this._glisse=e,(e,t)=>void this._ordonner(e,t));constructor(){super(),this.etats=null,this.ouvrirInitial=null,this._ouvert=null,this._initial=null,this._dernier=null,this._glisse=null,this._ordre=null,this._annonce=``,this._archivesOuverts=!1,this._quitterVers=null,this._erreur=null}firstUpdated(){this.ouvrirInitial&&this._ouvrir(this.ouvrirInitial),this.querySelector(`h1`)?.focus()}_modele(e){let t=this.ctx.etat.modeles?.get(e)??null,n=this._dernier?.id===e?this._dernier:null;return t&&n?n.version>t.version?n:t:t??n}_actifs(){let e=ht(this.ctx.etat);if(!this._ordre)return e;let t=new Map(e.map(e=>[e.id,e])),n=this._ordre.map(e=>t.get(e)).filter(e=>!!e);return n.length===e.length?n:e}_demander(e){e!==this._ouvert&&(this.querySelector(`kf-fiche-modele`)?.modifiee()?this._quitterVers=e:this._ouvrir(e))}_ouvrir(e){if(this._quitterVers=null,e===$o)this._ouvert=$o,this._initial=Ft(this.ctx.etat);else{let t=this._modele(e);if(!t)return;this._ouvert=e,this._initial=It(t,this.ctx.etat)}this.updateComplete.then(()=>{let e=this.querySelector(`kf-fiche-modele`);e?.scrollIntoView?.({block:`start`,behavior:`smooth`}),e?.querySelector(`#kf-modele-titre`)?.focus()})}async _ordonner(e,t){let n=_t(this._actifs().map(e=>e.id),e,t);this._ordre=n,this._erreur=null;try{await this.appel(`modele/ordonner`,{modele_ids:n})}catch(e){this._erreur=Ye(e)??w.erreurs.inattendue}finally{this._ordre=null}}_clavier(e,t,n){let r=e.key===`ArrowUp`?-1:+(e.key===`ArrowDown`);if(!r)return;e.preventDefault();let i=this._actifs().length,a=t+r;a<0||a>=i||(this._annonce=w.modeles.parametres.position(n.nom,a+1,i),this._ordonner(t,a),this.updateComplete.then(()=>this.querySelector(`[data-modele="${n.id}"] .poignee-modele`)?.focus()))}_ligne(e,t){let{etat:n}=this.ctx,r=w.modeles.parametres,i=this._ouvert===e.id,a=Et(e,n),o=this._glisse&&t===this._glisse.de;return y`<li
      class="ligne-param-modele ${i?`courante`:``} ${o?`glissee`:``} ${e.archive?`archivee`:``}"
      data-modele=${e.id}
    >
      ${t===null?x:y`<button
            type="button"
            class="poignee-modele"
            aria-label=${r.deplacer(e.nom)}
            ?disabled=${!this.ctx.actif}
            @pointerdown=${e=>this._glisser.commencer(e,t)}
            @keydown=${n=>this._clavier(n,t,e)}
          >
            <svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true">
              ${[3,9,15].map(e=>De`<circle cx="3" cy=${e} r="1.6" fill="currentColor"></circle>
                  <circle cx="9" cy=${e} r="1.6" fill="currentColor"></circle>`)}
            </svg>
          </button>`}
      <button
        type="button"
        class="choisir-param-modele"
        aria-current=${i?`true`:`false`}
        @click=${()=>this._demander(e.id)}
      >
        ${ln(e.contenu,n,38)}
        <span class="textes-modele">
          <span class="nom-modele">${e.nom}</span>
          <span class="resume-modele">${wt(e,n)}</span>
          ${a.map(e=>y`<span class="avertissement-modele">${e}</span>`)}
        </span>
      </button>
    </li>`}_liste(){let e=this._actifs(),t=this._glisse;return y`<ul class="liste-param-modeles">
      ${(t?_t(e,t.de,t.vers):e).map(t=>this._ligne(t,e.indexOf(t)))}
    </ul>`}_fiche(){if(!this._ouvert||!this._initial)return x;let e=this._ouvert===$o?null:this._modele(this._ouvert);return this._ouvert!==$o&&!e?x:y`<kf-fiche-modele
      .ctx=${this.ctx}
      .modele=${e}
      .initial=${this._initial}
      .etats=${this.etats}
      .appel=${this.appel}
      .surEnregistre=${e=>{this._dernier=e,this._ouvert=e.id,this._initial=It(e,this.ctx.etat)}}
      .surSupprime=${()=>{this._ouvert=null,this._initial=null,this._dernier=null}}
      .surRecharger=${()=>{let e=this._ouvert;this._dernier=null,e&&e!==$o&&this._ouvrir(e)}}
    ></kf-fiche-modele>`}render(){let e=w.modeles.parametres,t=gt(this.ctx.etat);return y`<div class="page-modeles">
      <nav class="fil-param" aria-label=${e.titre}>
        <button type="button" class="lien retour-parametres" @click=${()=>this.surRetour()}>${e.fil}</button>
        <span aria-hidden="true">›</span>
        <span aria-current="page">${e.titre}</span>
      </nav>
      <h1 tabindex="-1">${e.titre}</h1>
      <p class="intro-modeles">${e.intro}</p>
      ${this._erreur?y`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:x}
      <section class="carte-param liste-modeles-param" aria-labelledby="kf-liste-modeles">
        <h2 id="kf-liste-modeles" class="visuellement-cache">${e.liste}</h2>
        ${ht(this.ctx.etat).length?this._liste():y`<p class="aide">${e.aucun}</p>`}
        <button
          type="button"
          class="nouveau-modele"
          ?disabled=${!this.ctx.actif}
          @click=${()=>this._demander($o)}
        >
          ${e.nouveau}
        </button>
        ${t.length?y`<details class="archives-modeles" ?open=${this._archivesOuverts}>
              <summary @click=${e=>{e.preventDefault(),this._archivesOuverts=!this._archivesOuverts}}>${e.archives(t.length)}</summary>
              <ul class="liste-archives-modeles">
                ${t.map(e=>this._ligne(e,null))}
              </ul>
            </details>`:x}
      </section>
      <div class="visuellement-cache" aria-live="polite">${this._annonce}</div>
      ${this._quitterVers?y`<kf-confirmation-inline
            .texte=${w.modeles.fiche.quitter}
            .libelle=${w.modeles.fiche.abandonner}
            .danger=${!0}
            .surConfirmer=${()=>this._ouvrir(this._quitterVers)}
            .surAnnuler=${()=>this._quitterVers=null}
          ></kf-confirmation-inline>`:x}
      ${this._fiche()}
    </div>`}}),E(`kf-parametres`,class extends k{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},erreurComptes:{type:Boolean},personnes:{attribute:!1},etats:{attribute:!1},destinataires:{attribute:!1},erreurDestinataires:{type:Boolean},page:{attribute:!1},modeleOuvert:{attribute:!1}};surPage=()=>void 0;appel=()=>Promise.resolve();tester=()=>Promise.resolve({envoyees:[],erreurs:[]});lireComptes=()=>Promise.resolve(this.utilisateurs);surRetour=()=>void 0;ouvrirCarte=()=>void 0;lireApercu=()=>Promise.reject(/* @__PURE__ */ Error(`aperçu indisponible`));ouvrir=``;constructor(){super(),this.utilisateurs=null,this.erreurComptes=!1,this.personnes=null,this.etats=null,this.destinataires=null,this.erreurDestinataires=!1,this.page=``,this.modeleOuvert=null}async firstUpdated(){let[e,t]=this.ouvrir.split(`:`);if(!e)return;await this.updateComplete;let n=this.querySelector(`kf-param-membres`),r=this.querySelector(`kf-param-projets`),i=this.querySelector(`kf-param-options`),a=this.querySelector(`kf-param-groupes`),o=this.querySelector(`kf-param-archives`);if(e===`membre`&&t&&n?.ouvrir(t),e===`archiver-membre`&&t&&n?.demanderArchivage(t),e===`archiver-groupe`&&t&&a?.demanderArchivage(t),e===`refus-archivage`&&t&&n?.archiverDirectement(t),e===`archives`&&o?.deplier(),e===`recurrences`||e===`reprise`){let n=this.querySelector(`kf-param-recurrences`);n?.scrollIntoView?.({block:`start`}),e===`reprise`&&t&&n?.ouvrirReprise(t)}if((e===`tirelires`||e===`tirelire`||e===`options`)&&(this.querySelector(e===`options`?`kf-param-options .options`:`kf-param-etoiles`)?.scrollIntoView?.({block:`start`}),e===`tirelire`&&t&&this.querySelector(`kf-param-etoiles`)?.ouvrir(t)),e===`notifications`&&this.querySelector(`kf-param-notifications`)?.scrollIntoView?.({block:`start`}),e===`projet`&&t&&r?.ouvrir(t),e===`refus-membre`){let e=[...this.ctx.etat.membres.values()].find(e=>e.id!==this.ctx.acteur.membreId&&Bn(this.ctx.etat,e.id));e&&n?.supprimerDirectement(e.id)}if(e===`confirmer-ecran`){let e=()=>{let t=this.utilisateurs?.find(e=>e.eligible_ecran&&!e.ecran);t?i?.demanderEcran(t.id,!0):setTimeout(e,100)};e()}}_ligneModeles(){if(!this.ctx.etat.modeles)return y``;let e=w.modeles.parametres,t=ht(this.ctx.etat).length;return y`<button type="button" class="carte-param ligne-nav-modeles" @click=${()=>this.surPage(`modeles`)}>
      <span class="titre-nav">${e.ligne}</span>
      <span class="mention">${e.ligneNombre(t)}</span>
      <span aria-hidden="true" class="chevron">›</span>
    </button>`}render(){let e=w.parametres;return this.page===`modeles`&&this.ctx.etat.modeles?y`<div class="parametres">
        <kf-param-modeles
          .ctx=${this.ctx}
          .etats=${this.etats}
          .appel=${this.appel}
          .ouvrirInitial=${this.modeleOuvert}
          .surRetour=${()=>this.surPage(``)}
        ></kf-param-modeles>
      </div>`:y`<div class="parametres">
      <div class="tete-parametres">
        <button type="button" class="bouton petit retour" @click=${()=>this.surRetour()}>${e.retour}</button>
        <h1>${e.titre}</h1>
        <span class="mention">${e.reserve}</span>
      </div>
      <div class="grille-parametres">
        <kf-param-membres
          .ctx=${this.ctx}
          .utilisateurs=${this.utilisateurs}
          .personnes=${this.personnes}
          .destinataires=${this.destinataires}
          .appel=${this.appel}
        ></kf-param-membres>
        <kf-param-options
          .ctx=${this.ctx}
          .utilisateurs=${this.utilisateurs}
          .erreurComptes=${this.erreurComptes}
          .appel=${this.appel}
          .lireComptes=${this.lireComptes}
        ></kf-param-options>
        <kf-param-etoiles .ctx=${this.ctx} .appel=${this.appel}></kf-param-etoiles>
        <kf-param-notifications
          .ctx=${this.ctx}
          .destinataires=${this.destinataires}
          .erreurDestinataires=${this.erreurDestinataires}
          .appel=${this.appel}
          .tester=${this.tester}
        ></kf-param-notifications>
        <kf-param-groupes .ctx=${this.ctx} .appel=${this.appel}></kf-param-groupes>
        <kf-param-projets .ctx=${this.ctx} .etats=${this.etats} .appel=${this.appel}></kf-param-projets>
        <kf-param-recurrences
          .ctx=${this.ctx}
          .appel=${this.appel}
          .ouvrirCarte=${this.ouvrirCarte}
          .lireApercu=${this.lireApercu}
        ></kf-param-recurrences>
        ${this._ligneModeles()}
        <kf-param-archives .ctx=${this.ctx} .appel=${this.appel}></kf-param-archives>
      </div>
    </div>`}});var es=(e,t,n)=>{let r=/* @__PURE__ */ new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},Y=Ut(class extends Wt{constructor(e){if(super(e),e.type!==A.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=_n(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=F(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=F(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=F(i[d],a[m]),mn(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=F(i[f],a[p]),mn(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=es(o,p,m),u=es(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=mn(e,i[d]);F(t,a[p]),c[p]=t}else c[p]=F(n,a[p]),mn(e,i[d],n),i[t]=null;p++}else vn(i[f]),f--}else vn(i[d]),d++;for(;p<=m;){let t=mn(e,c[m+1]);F(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&vn(e)}return this.ut=o,gn(e,c),b}});function ts(e){return[...e].filter(e=>e.statut===`idee`&&!e.archive_le).sort((e,t)=>e.cree_le<t.cree_le?-1:e.cree_le>t.cree_le?1:e.id<t.id?-1:1)}function ns(e,t){let n=e.envie?.membre??e.cree_par;return n?t.membres.get(n):void 0}E(`kf-ligne-a-valider`,class extends k{static properties={ctx:{attribute:!1},ticket:{attribute:!1},_nature:{state:!0},_confirmerEcart:{state:!0}};constructor(){super(),this._nature=null,this._confirmerEcart=!1}_ecarterEnvie(){this._confirmerEcart=!1,this.ctx.action({type:`ecarter`,ticketId:this.ticket.id,confirme:!0})}_natureCourante(){return this._nature??this.ctx.etat.projets.get(this.ticket.projet)?.nature_par_defaut??`obligatoire`}_picto(){let e=this.ticket,t=P(e.picto),n=this.ctx.etat.projets.get(e.projet);return y`<span class="picto-valider" aria-hidden="true">${t===`emoji`?e.picto:t===`mdi`&&e.picto?y`<kf-icone .icone=${e.picto} .repli=${`•`}></kf-icone>`:y`<kf-icone .icone=${n?.icone??``} .repli=${`•`}></kf-icone>`}</span>`}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket,a=w.enfants.aValider,o=ns(i,e),s=o?.prenom??``,c=!n||r.has(i.id)||!yr(t,i),l=i.envie?.etat===`reservee`,u=i.envie?a.envieDe(s,i.envie.prix):o?a.ideeDe(o.prenom):i.cree_par_systeme?a.parAutomatisation:a.ideeProposee,d=this._natureCourante(),f=y`<button
      type="button"
      class="bouton petit ouvrir"
      @click=${()=>this.ctx.action({type:`apercu`,ticketId:i.id})}
    >
      ${a.ouvrir}
    </button>`;return y`<div class="ligne-valider-enfant ${i.envie?`envie`:``}" data-ticket=${i.id}>
      <span class="qui-valider">
        <kf-avatar .membre=${o} .taille=${40} .texte=${`?`} .pointille=${!o}></kf-avatar>
        ${this._picto()}
      </span>
      <span class="corps-valider">
        <span class="genre ${i.envie?`genre-envie`:``}">${u}</span>
        <span class="titre-valider">${i.titre}</span>
        <span class="mention">${e.projets.get(i.projet)?.nom??w.carte.projetInconnu}</span>
      </span>
      <span class="actions-valider">
        ${i.envie?y`<span class="choix-envie">
                <button
                  type="button"
                  class="bouton succes petit oui"
                  ?disabled=${c}
                  @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id})}
                >
                  ${a.oui}
                </button>
                ${l?y`<span class="aide">${a.ouiAide(i.envie.prix,s)}</span>`:x}
              </span>
              ${this._confirmerEcart?y`<kf-confirmation-inline
                    class="confirmer-ecart"
                    .texte=${a.confirmerEcart(i.envie.prix,s,l)}
                    .libelle=${a.ouiEcarter}
                    .occupe=${c}
                    .surConfirmer=${()=>this._ecarterEnvie()}
                    .surAnnuler=${()=>this._confirmerEcart=!1}
                  ></kf-confirmation-inline>`:y`<span class="choix-envie">
                    <button
                      type="button"
                      class="bouton petit pas-maintenant"
                      ?disabled=${c}
                      @click=${()=>this._confirmerEcart=!0}
                    >
                      ${a.pasMaintenant}
                    </button>
                    ${l?y`<span class="aide">${a.nonAide(i.envie.prix,s)}</span>`:x}
                  </span>`}
              ${f}`:y`<span class="segment-fiche nature-valider" role="radiogroup" aria-label=${a.nature}>
                <button
                  type="button"
                  role="radio"
                  data-valeur="coup_de_main"
                  aria-checked=${d===`coup_de_main`?`true`:`false`}
                  title=${a.natureEtoile}
                  aria-label=${a.natureEtoile}
                  @click=${()=>this._nature=`coup_de_main`}
                >
                  ${W(18)}
                </button>
                <button
                  type="button"
                  role="radio"
                  data-valeur="obligatoire"
                  aria-checked=${d===`obligatoire`?`true`:`false`}
                  title=${a.natureEpingle}
                  aria-label=${a.natureEpingle}
                  @click=${()=>this._nature=`obligatoire`}
                >
                  ${Ai(18)}
                </button>
              </span>
              <button
                type="button"
                class="bouton succes petit valider"
                ?disabled=${c}
                @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id,nature:d})}
              >
                ${a.valider}
              </button>
              <button
                type="button"
                class="bouton petit ecarter"
                ?disabled=${c}
                @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
              >
                ${a.ecarter}
              </button>
              ${f}`}
      </span>
    </div>`}}),E(`kf-idees-a-valider`,class extends k{static properties={ctx:{attribute:!1}};surRetour=()=>void 0;render(){let e=w.enfants.aValider,t=ts(this.ctx.etat.tickets.values());return y`<section class="idees-a-valider" aria-labelledby="kf-titre-idees-a-valider">
      <div class="tete-idee">
        <button type="button" class="bouton" @click=${()=>this.surRetour()}>← ${e.retour}</button>
        <h1 id="kf-titre-idees-a-valider">${e.titre}</h1>
        <span class="nombre">${t.length}</span>
      </div>
      ${t.length===0?y`<p class="aide">${e.vide}</p>`:x}
      <div class="liste-a-valider">
        ${Y(t,e=>e.id,e=>y`<kf-ligne-a-valider .ctx=${this.ctx} .ticket=${e}></kf-ligne-a-valider>`)}
      </div>
    </section>`}});var rs=`kanban_familial`,is=[1e3,2e3,5e3,1e4,3e4],as=class{connexion;observateur;horloge;_etat=`arrete`;_desabonner=null;_generation=0;_essais=0;_minuterie=null;auNomDe=null;_surPret=()=>this._pret();_surDeconnecte=()=>this._deconnecte();_surErreurReconnexion=()=>this._sessionExpiree();constructor(e,t,n=We){this.connexion=e,this.observateur=t,this.horloge=n}get etat(){return this._etat}demarrer(){this._etat===`arrete`&&(this.connexion.addEventListener(`ready`,this._surPret),this.connexion.addEventListener(`disconnected`,this._surDeconnecte),this.connexion.addEventListener(`reconnect-error`,this._surErreurReconnexion),this._essais=0,this._abonner())}arreter(){if(this._etat===`arrete`)return;this.connexion.removeEventListener(`ready`,this._surPret),this.connexion.removeEventListener(`disconnected`,this._surDeconnecte),this.connexion.removeEventListener(`reconnect-error`,this._surErreurReconnexion),this._annulerMinuterie(),this._generation+=1;let e=this._desabonner;this._desabonner=null,e&&e().catch(()=>void 0),this._changerEtat(`arrete`)}_changerEtat(e){this._etat!==e&&(this._etat=e,this.observateur.surEtat(e))}async _abonner(){this._annulerMinuterie();let e=++this._generation;this._desabonner=null,this._etat!==`deconnecte`&&this._etat!==`indisponible`&&this._changerEtat(`connexion`);try{let t=await this.connexion.subscribeMessage(t=>{e===this._generation&&this._recevoir(t)},{type:`${rs}/subscribe`},{resubscribe:!1});if(e!==this._generation){t().catch(()=>void 0);return}this._desabonner=t}catch(t){if(e!==this._generation)return;let n=T(t);if(n===3){this._changerEtat(`deconnecte`);return}n===`not_loaded`&&this._changerEtat(`indisponible`),this._planifier()}}_recevoir(e){switch(e.type){case`instantane`:{let{type:t,...n}=e;this._essais=0,this.observateur.surInstantane(n),this._changerEtat(`abonne`);break}case`changements`:this.observateur.surChangements(e.changements),e.changements.some(e=>e.collection===`membre`||e.collection===`ecrans`)&&this._relireMoi();break;case`fin`:this._generation+=1,this._desabonner?.().catch(()=>void 0),this._desabonner=null,this._changerEtat(`indisponible`),this._planifier()}}async _relireMoi(){try{let e=await this.connexion.sendMessagePromise({type:`${rs}/tableau`});e?.moi&&this._etat!==`arrete`&&this.observateur.surMoi(e.moi)}catch{}}_planifier(){this._annulerMinuterie();let e=is[Math.min(this._essais,is.length-1)];this._essais+=1,this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this._abonner()},e)}_annulerMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}_pret(){this._etat!==`arrete`&&this._etat!==`session_expiree`&&(this._essais=0,this._abonner())}_deconnecte(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`deconnecte`))}_sessionExpiree(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`session_expiree`))}async appel(e,t={}){let n={type:`${rs}/${e}`,...t};return this.auNomDe&&(n.au_nom_de=this.auNomDe),this.connexion.sendMessagePromise(n)}lecture(e){return this.connexion.sendMessagePromise({type:`${rs}/${e}`})}async commande(e,t){let n=await this.appel(e,t);return n?.ticket&&this.observateur.surTicket(n.ticket),n?.ticket}creer(e){return this.commande(`ticket/creer`,e)}modifier(e,t,n){return this.commande(`ticket/modifier`,{ticket_id:e,version:t,...n})}archiver(e){return this.commande(`ticket/archiver`,{ticket_id:e.id,version:e.version})}async supprimer(e){await this.appel(`ticket/supprimer`,{ticket_id:e.id,version:e.version})}deplacer(e,t,n,r){let i={ticket_id:e.id,version:e.version,statut:t};return n!==void 0&&(i.ordre=n),r!==void 0&&(i.attente=r),this.commande(`ticket/deplacer`,i)}prendre(e){return this.commande(`ticket/prendre`,{ticket_id:e.id,version:e.version})}rendre(e){return this.commande(`ticket/rendre`,{ticket_id:e.id,version:e.version})}valider(e,t){let n={ticket_id:e.id,version:e.version};return t!==void 0&&(n.nature=t),this.commande(`ticket/valider`,n)}ecarter(e){return this.commande(`ticket/ecarter`,{ticket_id:e.id,version:e.version})}async archiverMembre(e,t=!0){await this.appel(`membre/archiver`,{membre_id:e,archive:t})}async archiverGroupe(e,t=!0){await this.appel(`groupe/archiver`,{groupe_id:e,archive:t})}async destinatairesNotifications(){return(await this.lecture(`notifications/destinataires`))?.destinataires??[]}async _recurrence(e,t){let n=await this.appel(`recurrence/${e}`,t);return n?.ticket&&this.observateur.surTicket(n.ticket),n}creerRecurrence(e){return this._recurrence(`creer`,e)}modifierRecurrence(e,t,n){return this._recurrence(`modifier`,{recurrence_id:e,version:t,...n})}activerRecurrence(e,t,n){return this._recurrence(`activer`,{recurrence_id:e,version:t,active:n})}async supprimerRecurrence(e,t){await this.appel(`recurrence/supprimer`,{recurrence_id:e,version:t})}apercuRecurrence(e){return this.connexion.sendMessagePromise({type:`${rs}/recurrence/apercu`,...e})}assigner(e,t,n){return this.commande(`ticket/assigner`,{ticket_id:e.id,version:e.version,assignes:t,groupe:n})}async proposerEnvie(e){let t=await this.appel(`envie/proposer`,e);return t?.ticket&&this.observateur.surTicket(t.ticket),t}async corrigerEtoiles(e,t,n){let r={membre_id:e,montant:t};return n&&(r.motif=n),(await this.appel(`etoiles/corriger`,r))?.etoiles}async journalEtoiles(e,t=20){let n={limite:t};return e&&(n.membre_id=e),(await this.appel(`etoiles/journal`,n))?.mouvements??[]}testerNotification(e){return this.connexion.sendMessagePromise({type:`${rs}/notifications/tester`,membre_id:e})}},os=y`<span class="jauge-douce" aria-hidden="true"><span></span><span></span><span></span></span>`,ss=8e3;E(`kf-notifications`,class extends k{static properties={notifications:{attribute:!1}};surFermer=()=>void 0;constructor(){super(),this.notifications=[]}surSuspendre=()=>void 0;surReprendre=()=>void 0;_fermerBouton(e){return y`<button
      type="button"
      class="bouton-icone"
      aria-label=${w.notifications.fermer}
      @click=${()=>this.surFermer(e.id)}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
      </svg>
    </button>`}_info(e){return y`<div
      class="notification info"
      data-notification=${e.id}
      @pointerenter=${()=>this.surSuspendre(e.id)}
      @pointerleave=${()=>this.surReprendre(e.id)}
      @focusin=${()=>this.surSuspendre(e.id)}
      @focusout=${t=>{let n=t.relatedTarget;n&&t.currentTarget.contains(n)||this.surReprendre(e.id)}}
    >
      <span class="texte">${e.titre?y`<strong>${e.titre}</strong>`:x}<span>${e.texte}</span></span>
      ${e.action?y`<button
            type="button"
            class="action-notification"
            @click=${()=>{let t=e.action;this.surFermer(e.id),t?.faire()}}
          >
            ${e.action.libelle}
          </button>`:this._fermerBouton(e)}
    </div>`}render(){let e=this.notifications.filter(e=>!e.info),t=this.notifications.filter(e=>e.info);return y`<div class="notifications" role="alert" aria-live="assertive" aria-label=${w.notifications.region}>
        ${Y(e,e=>e.id,e=>y`<div class="notification ${e.doux?`douce`:``}">
            ${e.doux?os:x}
            <span class="texte">${e.titre?y`<strong>${e.titre}</strong>`:x}<span>${e.texte}</span></span>
            ${this._fermerBouton(e)}
          </div>`)}
      </div>
      <div class="notifications-info" role="status" aria-live="polite" aria-label=${w.notifications.regionInfo}>
        ${Y(t,e=>e.id,e=>this._info(e))}
      </div>`}}),E(`kf-apercu`,class extends k{static properties={ctx:{attribute:!1},ticket:{attribute:!1},_regle:{state:!0}};surFermer=()=>void 0;lireRegle=null;lienEdition=null;surLienEdition=()=>void 0;constructor(){super(),this._regle=null}firstUpdated(){L(this.querySelector(`dialog`)),this.querySelector(`button.fermer`)?.focus(),this._lireRegle()}async _lireRegle(){let e=this.ticket.recurrence_id;if(e&&this.lireRegle&&this.ctx.etat.recurrences.has(e))try{let t=await this.lireRegle(e);this.isConnected&&(this._regle=t)}catch{}}_ligneRecurrence(){let e=this.ticket,t=e.recurrence_id?this.ctx.etat.recurrences.get(e.recurrence_id):void 0;if(!t)return x;let n=w.recurrence,r=[n.ticketRecurrent];e.occurrence&&r.push(n.carteNumeroCourt(e.occurrence));let i=this._regle,a=i?.carte_ouverte===e.id,o=eo(t,e,i,this.ctx.etat);return t.active?o?r.push(o):a&&i?.terminee&&r.push(n.derniereFois):r.push(t.terminee_le?n.terminee:n.arretee),y`<p class="ligne-recurrence">${io}<span>${r.join(` · `)}</span></p>`}_fermer=e=>{e?.preventDefault(),this.surFermer()};_actions(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket;if(!n)return x;let a=r.has(i.id),o=xr(t,i,e,H),s=t.ecranPartage,c=[];return _r(t,i,e)&&c.push(y`<button
        type="button"
        class="bouton primaire"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`prendre`,ticketId:i.id})}
      >
        ${s?w.actions.prendreEcran:w.actions.prendre}
      </button>`),vr(t,i)&&c.push(y`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`rendre`,ticketId:i.id})}
      >
        ${s?w.actions.rendreEcran:w.actions.rendre}
      </button>`),yr(t,i)&&c.push(y`<button
        type="button"
        class="bouton succes"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id})}
      >
        ${w.actions.valider}
      </button>`),br(t,i)&&c.push(y`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
      >
        ${w.actions.ecarter}
      </button>`),y`${o.length?y`<div role="group" aria-label=${w.actions.deplacerVers} class="deplacer-vers">
            <span class="etiquette-filtre">${w.actions.deplacerVers}</span>
            <div class="groupe-puces">
              ${o.map(e=>y`<button
                  type="button"
                  class="puce"
                  data-statut=${e}
                  ?disabled=${a}
                  @click=${()=>this.ctx.action({type:`deplacer`,ticketId:i.id,statut:e})}
                >
                  <span class="pastille" style=${j({background:M[e]})}></span>${w.colonnes[e]}
                </button>`)}
            </div>
          </div>`:x}
      ${c.length?y`<div class="boutons" style="justify-content:flex-start">${c}</div>`:x}`}render(){let{etat:e,maintenant:t}=this.ctx,n=this.ticket,r=e.projets.get(n.projet),i=n.groupe?e.groupes.get(n.groupe):void 0,a=n.cree_par?e.membres.get(n.cree_par):void 0,o=rt(n,t),s=P(n.picto),c=this.ctx.acteur.profil===`parent`;return y`<dialog
      class=${this.ctx.etroit?`plein-ecran`:``}
      aria-labelledby="kf-titre-apercu"
      @cancel=${this._fermer}
      @click=${e=>yn(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-apercu">
          ${s===`emoji`?y`<span class="picto" aria-hidden="true">${n.picto}</span>`:s===`mdi`&&n.picto?y`<kf-icone class="picto" .icone=${n.picto} .repli=${n.picto.slice(4)}></kf-icone>`:x}${n.titre}
        </h2>
        <dl class="champs-apercu">
          <dt>${w.apercu.projet}</dt>
          <dd>
            <span class="pastille" style=${j({background:N(r?.couleur)})}></span>
            ${r?.nom??w.carte.projetInconnu}
          </dd>
          <dt>${w.apercu.statut}</dt>
          <dd>
            <span class="pastille" style=${j({background:M[n.statut]})}></span>
            ${w.colonnes[n.statut]}
          </dd>
          <dt>${n.assignes.length||!i?w.apercu.assignes:w.apercu.groupe}</dt>
          <dd class="assignes">
            ${n.assignes.length?n.assignes.map(t=>{let n=e.membres.get(t);return y`<span class="qui" style="font-size:14px"
                    ><kf-avatar .membre=${n} .taille=${24}></kf-avatar>${n?.prenom??`?`}</span
                  >`}):n.groupe?w.apercu.groupeAPrendre(i?.nom??n.groupe):w.apercu.personne}
          </dd>
          <dt>${w.fiche.nature}</dt>
          <dd class="nature-apercu">
            ${n.nature===`coup_de_main`?w.natures.coupDeMainEtoile:w.natures.obligatoire}
            ${c?x:y`<span class="mention">· ${w.natures.choisiParUnParent}</span>`}
          </dd>
          <dt>${w.apercu.priorite}</dt>
          <dd>
            ${w.apercu.priorites[n.priorite]}
            ${n.priorite===`haute`?y`<span class="prioritaire">${w.carte.prioritaire}</span>`:x}
          </dd>
          ${n.echeance?y`<dt>${w.apercu.echeance}</dt>
                <dd class=${o?`echeance en-retard`:``}>
                  ${dt(n.echeance,t)}
                  ${o?y`· ${w.carte.enRetard}`:x}
                </dd>`:x}
          ${n.attente?y`<dt>${w.apercu.attente}</dt>
                <dd>${n.attente.motif}</dd>
                ${n.attente.relance_le?y`<dt>${w.apercu.relance}</dt>
                      <dd class=${ft(n,t)?`relance-echue`:``}>
                        ${st(n.attente.relance_le)}
                        ${ft(n,t)?y`· ${w.apercu.aRelancer}`:x}
                      </dd>`:x}`:x}
          ${n.etiquettes.length?y`<dt>${w.apercu.etiquettes}</dt>
                <dd>${n.etiquettes.map(e=>y`<span class="groupe-a-prendre">${e}</span>`)}</dd>`:x}
        </dl>
        ${this._ligneRecurrence()}
        ${n.description?y`<div>
              <span class="etiquette-filtre">${w.apercu.description}</span>
              <div class="description"><kf-markdown .texte=${n.description}></kf-markdown></div>
            </div>`:x}
        <div class="historique">
          ${a?n.statut===`idee`?y`${w.carte.proposeePar(a.prenom)} · `:y`${w.apercu.creePar(a.prenom)} · `:n.cree_par_systeme?y`<span class="cree-par-automatisation"
                    >${n.recurrence_id?w.recurrence.creeeParLaRepetition:w.apercu.creeParAutomatisation}</span
                  >
                  · `:x}
          ${w.apercu.creeLe(lt(n.cree_le))} ·
          ${w.apercu.majLe(lt(n.maj_le))}
          ${n.statut===`fait`&&n.fait_le?y` · ${w.apercu.faitLe(lt(n.fait_le))}`:x}
        </div>
        ${this._actions()}
        <div class="boutons">
          ${this.lienEdition?y`<a
                class="bouton primaire lien-edition"
                href=${this.lienEdition}
                @click=${e=>{e.preventDefault(),this.lienEdition&&this.surLienEdition(this.lienEdition)}}
                >${w.carteMurale.modifierDansKanban}</a
              >`:x}
          <button type="button" class="bouton fermer" @click=${this._fermer}>${w.actions.fermer}</button>
        </div>
      </div>
    </dialog>`}});function cs(e,t,n){let r=new Set(e??n);r.has(t)?r.delete(t):r.add(t);let i=n.filter(e=>r.has(e));return i.length===0||i.length===n.length?null:i}E(`kf-barre-filtres`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},compteur:{type:String}};constructor(){super(),this.compteur=``}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=Qr(e),n=t.map(e=>e.id),r=new Set(this.vue.projets??n),i=$r(e),a=i.map(e=>e.id),o=this.vue.groupe===null?this.vue.membres:null,s=[[`aucun`,w.filtres.aucun],[`projet`,w.filtres.projet],[`personne`,w.filtres.personne]];return y`<div class="filtres" role="group" aria-label=${w.filtres.groupe}>
      <span class="etiquette-filtre">${w.filtres.projets}</span>
      <div class="groupe-puces">
        ${t.map(e=>y`<button
            type="button"
            class="puce"
            aria-pressed=${r.has(e.id)?`true`:`false`}
            @click=${()=>this._changer({projets:cs(this.vue.projets,e.id,n)})}
          >
            <span class="pastille" style=${j({background:N(e.couleur)})}></span>${e.nom}
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${w.filtres.personnes}</span>
      <div class="groupe-puces">
        <button
          type="button"
          class="puce"
          aria-pressed=${this.vue.groupe===null&&this.vue.membres===null?`true`:`false`}
          @click=${()=>this._changer({groupe:null,membres:null})}
        >
          ${w.filtres.toutLeMonde}
        </button>
        ${ti(e).map(e=>y`<button
            type="button"
            class="puce"
            aria-pressed=${this.vue.groupe===e.id?`true`:`false`}
            @click=${()=>this._changer({groupe:e.id,membres:null})}
          >
            ${e.nom}
          </button>`)}
        ${i.map(e=>y`<button
            type="button"
            class="puce avatar-seul"
            aria-label=${e.prenom}
            title=${e.prenom}
            aria-pressed=${o?.includes(e.id)?`true`:`false`}
            @click=${()=>this._changer({groupe:null,membres:cs(o??[],e.id,a)??null})}
          >
            <kf-avatar .membre=${e} .taille=${32}></kf-avatar>
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${w.filtres.regrouper}</span>
      <div class="segment">
        ${s.map(([e,t])=>y`<button
            type="button"
            aria-pressed=${this.vue.regroupement===e?`true`:`false`}
            @click=${()=>this._changer({regroupement:e})}
          >
            ${t}
          </button>`)}
      </div>
      <span class="compteur">${this.compteur}</span>
    </div>`}}),E(`kf-confirmation`,class extends k{static properties={titreTicket:{type:String}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.titreTicket=``}firstUpdated(){L(this.querySelector(`dialog`)),this.querySelector(`button.annuler`)?.focus()}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){return y`<dialog
      role="alertdialog"
      aria-labelledby="kf-titre-confirmation"
      @cancel=${this._annuler}
      @click=${e=>yn(e)&&this._annuler()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-confirmation">${w.confirmation.titre}</h2>
        <p>${this.titreTicket}</p>
        <p>${w.confirmation.texte}</p>
        <div class="boutons">
          <button type="button" class="bouton annuler" @click=${this._annuler}>
            ${w.actions.annuler}
          </button>
          <button type="button" class="bouton primaire confirmer" @click=${()=>this.surConfirmer()}>
            ${w.actions.ecarter}
          </button>
        </div>
      </div>
    </dialog>`}}),E(`kf-dialogue-attente`,class extends k{static properties={ticket:{attribute:!1},aujourdhui:{type:String},_motif:{state:!0},_relance:{state:!0}};surValider=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.aujourdhui=``,this._motif=``,this._relance=``}firstUpdated(){L(this.querySelector(`dialog`)),this.querySelector(`input[name=motif]`)?.focus()}_valider(e){e.preventDefault();let t=this._motif.trim();!t||t.length>200||this.surValider({motif:t,relance_le:this._relance||null})}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){let e=this._motif.trim().length===0;return y`<dialog
      aria-labelledby="kf-titre-attente"
      @cancel=${this._annuler}
      @click=${e=>yn(e)&&this._annuler()}
    >
      <form class="dialogue" method="dialog" @submit=${this._valider}>
        <h2 id="kf-titre-attente">${w.attente.titre(this.ticket.titre)}</h2>
        <label>
          ${w.attente.motif}
          <input
            name="motif"
            type="text"
            required
            maxlength=${200}
            placeholder=${w.attente.exemple}
            .value=${this._motif}
            @input=${e=>this._motif=e.target.value}
          />
        </label>
        <label>
          ${w.attente.relance}
          <input
            name="relance"
            type="date"
            min=${this.aujourdhui}
            .value=${this._relance}
            @input=${e=>this._relance=e.target.value}
          />
        </label>
        <div class="boutons">
          <button type="button" class="bouton" @click=${this._annuler}>${w.actions.annuler}</button>
          <button type="submit" class="bouton primaire" ?disabled=${e}>${w.attente.valider}</button>
        </div>
      </form>
    </dialog>`}});function ls(e,t){let n=e=>t.membres.get(e)?.role===`enfant`;return!!(e.assignes.some(n)||e.groupe&&t.groupes.get(e.groupe)?.membres.some(n))}function us(e,t){return e.envie||t.reglages.etoiles_actives===!1||!ls(e,t)?null:e.nature===`coup_de_main`?`etoile`:`epingle`}function ds(e,t){return us(e,t)===`etoile`}var fs=y`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="2" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
  <rect x="7" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
</svg>`,ps=y`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="1.5" y="2.5" width="9" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="none"></rect>
  <path d="M1.5 5h9M4 1v3M8 1v3" stroke="currentColor" stroke-width="1.3"></path>
</svg>`,ms=y`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <path d="M6 1l5 9H1z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"></path>
  <path d="M6 5v2.2M6 8.6v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path>
</svg>`,hs=y`<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;E(`kf-carte`,class extends k{static properties={ctx:{attribute:!1},ticket:{attribute:!1},couloir:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean},prendre:{type:Boolean},fixe:{type:Boolean}};constructor(){super(),this.couloir=``,this.membreCouloir=null,this.perso=!1,this.prendre=!1,this.fixe=!1}_action(e,t){t.stopPropagation(),this.ctx.action({type:e,ticketId:this.ticket.id})}_ouvrir(){this.ctx.action({type:`apercu`,ticketId:this.ticket.id})}_surClic(e){e.target.closest(`button`)||this.querySelector(`[data-glisser]`)||this._ouvrir()}_surTouche(e){e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),this._ouvrir())}_avatars(){let{etat:e}=this.ctx,t=this.ticket;if(t.assignes.length===0)return t.groupe?y`<span class="groupe-a-prendre">${e.groupes.get(t.groupe)?.nom??t.groupe} · ${w.carte.aPrendre}</span>`:x;let n=t.assignes.slice(0,3),r=t.assignes.length-n.length,i=t.assignes.map(t=>e.membres.get(t)?.prenom??`?`).join(`, `);return y`<span class="avatars" title=${i}>
      ${n.map(t=>{let n=e.membres.get(t);return n?y`<kf-avatar .membre=${n} .taille=${28}></kf-avatar>`:x})}
      ${r>0?y`<span class="plus">${w.carte.plus(r)}</span>`:x}
      <span class="visuellement-cache">${i}</span>
    </span>`}_picto(){let e=this.ticket,t=P(e.picto);if(t===`emoji`)return y`<span class="picto" aria-hidden="true">${e.picto}</span>`;if(t===`mdi`&&e.picto)return y`<kf-icone class="picto" .icone=${e.picto} .repli=${e.picto.slice(4)}></kf-icone>`;let n=this.ctx.etat.projets.get(e.projet);return n?y`<kf-icone class="picto picto-projet" .icone=${n.icone}></kf-icone>`:x}_echeance(){let e=this.ticket,{maintenant:t}=this.ctx;if(e.statut===`fait`)return e.fait_le?y`<span class="echeance">${w.carte.faitLe(ct(e.fait_le))}</span>`:x;if(!e.echeance)return x;if(rt(e,t)){let t=`${st(e.echeance.date)}${e.echeance.heure?` à ${e.echeance.heure}`:``}`;return y`<span class="echeance en-retard">${ms}${w.carte.enRetard} · ${t}</span>`}return y`<span class="echeance">${ps}${dt(e.echeance,t)}</span>`}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r,glisse:i}=this.ctx,a=this.ticket,o=e.projets.get(a.projet),s=r.has(a.id),c=!this.fixe&&n&&!s&&!i&&fr(t,a,a.statut),l=a.statut===`idee`,u=[`carte`,l?`idee`:``,a.statut===`fait`?`faite`:``,s?`envoi`:``,i?.ticketId===a.id?`source`:``,e.derniersCrees.has(a.id)?`depuis-modele`:``].filter(Boolean).join(` `),d=a.cree_par?e.membres.get(a.cree_par):void 0,f=this.membreCouloir===null?[]:a.assignes.filter(e=>e!==this.membreCouloir).map(t=>e.membres.get(t)?.prenom).filter(e=>!!e),p=!n||s,m=t.ecranPartage,h=l&&yr(t,a),ee=this.perso&&vr(t,a),te=this.prendre&&_r(t,a,e),ne=l&&a.assignes.length===0?x:this._avatars(),g=this._echeance(),re=a.recurrence_id?y`<span
          class="recurrent"
          role="img"
          aria-label=${w.recurrence.ticketRecurrent}
          title=${w.recurrence.ticketRecurrent}
          >${hs}</span
        >`:x,ie=ne===x&&g===x&&re===x?null:y`${ne} ${re}${g}`;return y`<article
      class=${u}
      tabindex="0"
      data-carte
      data-ticket=${a.id}
      data-couloir=${this.couloir}
      ?data-glisser=${c}
      aria-busy=${s?`true`:`false`}
      @click=${this._surClic}
      @keydown=${this._surTouche}
    >
      <span class="ligne-projet">
        <span class="pastille" style=${j({background:N(o?.couleur)})}></span>
        ${o?.nom??w.carte.projetInconnu}
        ${a.priorite===`haute`?y`<span class="prioritaire">${w.carte.prioritaire}</span>`:x}
        ${e.derniersCrees.has(a.id)?y`<span class="pastille-modele">${w.modeles.depuisModele}</span>`:x}
      </span>
      <span class="ligne-titre-carte"
        >${this._picto()}<span class="titre">${a.titre}</span>${ds(a,e)?y`<span class="etoile" role="img" aria-label=${w.natures.etoile} title=${w.natures.etoileTitre}
              >★</span
            >`:x}</span
      >
      ${a.statut===`en_attente`&&a.attente?y`<span class="attente"
            >${fs}<span
              >${a.attente.motif}${a.attente.relance_le&&!ft(a,this.ctx.maintenant)?` · ${w.carte.relance(st(a.attente.relance_le))}`:``}</span
            ></span
          >`:x}
      ${a.attente?.relance_le&&ft(a,this.ctx.maintenant)?y`<span class="relance-echue">${w.carte.aRelancer(st(a.attente.relance_le))}</span>`:x}
      ${l?y`<span class="mention">
            ${d?y`<kf-avatar .membre=${d} .taille=${24}></kf-avatar>
                  ${w.carte.proposeePar(d.prenom)}`:w.carte.ideeProposee}
          </span>`:x}
      ${ie?y`<span class="pied">${ie}</span>`:x}
      ${f.length?y`<span class="mention">${w.carte.avec(f.join(`, `))}</span>`:x}
      ${h||ee||te?y`<span class="actions-carte">
            ${h?y`<button
                    type="button"
                    class="bouton succes petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`valider`,e)}
                  >
                    ${w.actions.valider}
                  </button>
                  <button
                    type="button"
                    class="bouton petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`ecarter`,e)}
                  >
                    ${w.actions.ecarter}
                  </button>`:x}
            ${ee?y`<button
                  type="button"
                  class="bouton petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`rendre`,e)}
                >
                  ${m?w.actions.rendreEcran:w.actions.rendre}
                </button>`:x}
            ${te?y`<button
                  type="button"
                  class="bouton primaire petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`prendre`,e)}
                >
                  ${m?w.actions.prendreEcran:w.actions.prendre}
                </button>`:x}
          </span>`:x}
    </article>`}}),E(`kf-a-prendre`,class extends k{static properties={ctx:{attribute:!1},groupe:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.tickets=[]}render(){let e=w.personne.aPrendre(this.groupe.nom);return y`<section class="bloc" aria-label=${e}>
      <div>
        <h2>${e}</h2>
        <span class="aide">${w.personne.aPrendreAide}</span>
      </div>
      <div class="liste">
        ${Y(this.tickets,e=>e.id,e=>y`<kf-carte
            .ctx=${this.ctx}
            .ticket=${e}
            .couloir=${`prendre:${this.groupe.id}`}
            .prendre=${!0}
            .fixe=${!0}
          ></kf-carte>`)}
      </div>
    </section>`}}),E(`kf-a-valider`,class extends k{static properties={ctx:{attribute:!1},idees:{attribute:!1}};constructor(){super(),this.idees=[]}render(){let e=ts(this.idees);return y`<section class="bloc a-valider" aria-labelledby="kf-titre-a-valider">
      <div class="tete-colonne">
        <h2 id="kf-titre-a-valider">${w.personne.aValider}</h2>
        <span class="nombre">${e.length}</span>
      </div>
      ${e.length===0?y`<span class="aide">${w.personne.rienAValider}</span>`:x}
      ${Y(e,e=>e.id,e=>y`<kf-ligne-a-valider .ctx=${this.ctx} .ticket=${e}></kf-ligne-a-valider>`)}
    </section>`}});function gs(e,t){if(e.sansCreation||!wr(e.acteur,e.etat,[t]).length)return x;let n=e.acteur.profil===`parent`?w.creation.plusColonne(w.colonnes[t]):t===`idee`?w.creation.ideeColonne:w.creation.plusColonne(w.colonnes[t]);return y`<button
    type="button"
    class="bouton-plus"
    data-creer=${t}
    aria-label=${n}
    title=${n}
    ?disabled=${!e.actif}
    @click=${()=>e.action({type:`creer`,statut:t})}
  >
    +
  </button>`}E(`kf-colonne`,class extends k{static properties={ctx:{attribute:!1},statut:{type:String},tickets:{attribute:!1},zone:{type:String},couloir:{type:String},cellule:{type:Boolean},indication:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean}};constructor(){super(),this.tickets=[],this.zone=``,this.couloir=``,this.cellule=!1,this.indication=``,this.membreCouloir=null,this.perso=!1}render(){let{ctx:e,statut:t,tickets:n}=this,r=e.glisse,i=!!r?.zonesInterdites.has(this.zone),a=r?.cible?.zoneId===this.zone,o=null,s=!1;if(a&&r?.cible){let e=n.filter(e=>e.id!==r.ticketId);r.cible.index>=e.length?s=!0:o=e[r.cible.index].id}let c=w.colonnes[t],l=t===`en_cours`&&e.actif&&mr(e.acteur,e.etat);return y`<section
      class=${[`colonne`,this.cellule?`cellule`:``,i?`interdite`:``,a?`survolee`:``].filter(Boolean).join(` `)}
      aria-label=${c}
      data-zone=${this.zone}
      data-statut=${t}
      data-couloir=${this.couloir}
      data-defile
    >
      ${this.cellule?x:y`<div class="tete-colonne">
            <span
              class="pastille grande"
              style=${j({background:M[t]})}
            ></span>
            <h2>${c}</h2>
            <span class="nombre">${n.length}</span>
            ${this.indication?y`<span class="indication">${this.indication}</span>`:x}
            ${gs(e,t)}
          </div>`}
      ${l?y`<span class="message-limite" role="note"
            >${w.erreurs.limiteMessage(e.etat.reglages.limite_en_cours)}</span
          >`:x}
      ${Y(n,e=>`${this.couloir}:${e.id}`,t=>y`${o===t.id?y`<div class="emplacement" aria-hidden="true"></div>`:x}
          <kf-carte
            .ctx=${e}
            .ticket=${t}
            .couloir=${this.couloir}
            .membreCouloir=${this.membreCouloir}
            .perso=${this.perso}
          ></kf-carte>`)}
      ${s?y`<div class="emplacement" aria-hidden="true"></div>`:x}
    </section>`}});function _s(e,t){return t===`idee`?w.indications.idee:t===`fait`&&e.etat.reglages.archiver_fait?w.indicationFait(e.etat.reglages.archiver_fait_apres_jours):``}E(`kf-tableau`,class extends k{static properties={ctx:{attribute:!1},tickets:{attribute:!1},couloirs:{attribute:!1},statuts:{attribute:!1}};constructor(){super(),this.tickets=[],this.couloirs=null,this.statuts=H}_teteCouloir(e){if(e.type===`membre`&&e.membre){let t=e.membre?Gr(this.ctx.etat,e.membre.id):null;return y`<div class="tete-couloir" role="rowheader">
        <span class="nom"><kf-avatar .membre=${e.membre} .taille=${32}></kf-avatar>${e.titre}</span>
        ${t?y`<span class="badge-en-cours ${t.atteint?`atteint`:``}"
              >${w.personne.enCours(t.n,t.limite)}</span
            >`:x}
      </div>`}return e.type===`groupe`?y`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><kf-avatar .pointille=${!0} .texte=${tn(e.groupe?.nom??`?`)} .taille=${32}></kf-avatar
          >${e.titre}</span
        >
      </div>`:e.type===`projet`&&e.projet?y`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><span class="pastille grande" style=${j({background:N(e.projet.couleur)})}></span
          >${e.titre}</span
        >
        ${e.archive?y`<span class="mention">${w.carte.archive}</span>`:x}
      </div>`:y`<div class="tete-couloir" role="rowheader"><span class="nom">${e.titre}</span></div>`}_colonnes(){let e=zr(this.tickets);return y`<div class="defile-horizontal" data-defile>
      <div class="grille" style=${j({gridTemplateColumns:`repeat(${this.statuts.length}, minmax(180px, 1fr))`})}>
        ${this.statuts.map(t=>y`<kf-colonne
            .ctx=${this.ctx}
            .statut=${t}
            .tickets=${e[t]}
            .zone=${`:${t}`}
            .couloir=${``}
            .indication=${_s(this.ctx,t)}
          ></kf-colonne>`)}
      </div>
    </div>`}render(){if(!this.couloirs)return this._colonnes();let e=zr([...new Map(this.couloirs.flatMap(e=>e.tickets.map(e=>[e.id,e]))).values()]),t=this.ctx.acteur;return y`<div class="defile-horizontal" data-defile>
      <div
        class="couloirs"
        role="table"
        aria-label=${w.filtres.couloirs}
        style=${j({gridTemplateColumns:`130px repeat(${this.statuts.length}, minmax(150px, 1fr))`})}
      >
        <div class="tete-colonnes" role="row">
          <span role="columnheader"></span>
          ${this.statuts.map(t=>y`<span role="columnheader"
              ><span class="pastille grande" style=${j({background:M[t]})}></span
              >${w.colonnes[t]}<span class="nombre">${e[t].length}</span>${gs(this.ctx,t)}</span
            >`)}
        </div>
        ${Y(this.couloirs,e=>e.cle,e=>{let n=zr(e.tickets),r=e.type===`membre`?e.membre?.id??null:null;return y`<div class="couloir" role="row" aria-label=${e.titre}>
              ${this._teteCouloir(e)}
              ${this.statuts.map(i=>y`<kf-colonne
                  role="cell"
                  .ctx=${this.ctx}
                  .statut=${i}
                  .tickets=${n[i]}
                  .zone=${`${e.cle}:${i}`}
                  .couloir=${e.cle}
                  .cellule=${!0}
                  .membreCouloir=${r}
                  .perso=${r!==null&&r===t.membreId}
                ></kf-colonne>`)}
            </div>`})}
      </div>
    </div>`}});function vs(e,t,n=null){let{etat:r,acteur:i}=e,a=$r(r),o=a.map(e=>e.id),s=jr(t,i),c=t.groupe===null?t.membres:null,l=t=>e.action({type:`vue`,vue:t});return y`<div class="filtres" role="group" aria-label=${w.filtres.afficher}>
    <span class="etiquette-filtre">${w.filtres.afficher}</span>
    <div class="groupe-puces">
      ${i.membreId?y`<button
            type="button"
            class="puce"
            aria-pressed=${s?`true`:`false`}
            @click=${()=>l(kr(i.membreId))}
          >
            ${w.vues.mesTaches}
          </button>`:x}
      ${ti(r).map(e=>y`<button
          type="button"
          class="puce"
          aria-pressed=${t.groupe===e.id?`true`:`false`}
          @click=${()=>l(Ar(e.id))}
        >
          ${e.nom}
        </button>`)}
      <span class="separateur"></span>
      ${a.map(e=>y`<button
          type="button"
          class="puce"
          aria-pressed=${!s&&c?.includes(e.id)?`true`:`false`}
          @click=${()=>{let n=cs(s?[]:c??[],e.id,o);l({...t,groupe:null,membres:n??o})}}
        >
          <kf-avatar .membre=${e} .taille=${28}></kf-avatar>${e.prenom}
        </button>`)}
    </div>
    <span class="compteur"
      >${n?w.filtres.projetsDeLaCarte(n.map(e=>r.projets.get(e)?.nom??e)):w.filtres.tousLesProjets}</span
    >
  </div>`}E(`kf-vue-personne`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},aPrendre:{attribute:!1},tickets:{attribute:!1},statuts:{attribute:!1},projetsProposes:{attribute:!1},avecAValider:{attribute:!1}};constructor(){super(),this.visibles=[],this.aPrendre=null,this.tickets=[],this.statuts=H,this.projetsProposes=null,this.avecAValider=!0}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r}=e,i=jr(t,r),a=Lr(t,n)??[...n.membres.keys()],o=Hr(this.tickets,n,{membres:a,garderVides:!0,complets:!1}),s=this.visibles.filter(e=>e.statut===`idee`),c=(this.aPrendre??this.visibles).filter(e=>this.statuts.includes(e.statut));return y`${vs(e,t,this.projetsProposes)}
      ${i&&r.membreId?y`<div class="titre-mes-taches">
            <h2>${w.vues.mesTaches}</h2>
            <span class="mention">${qr(this.aPrendre??this.visibles,r.membreId,this.statuts)}</span>
          </div>`:x}
      ${i&&r.profil===`parent`&&this.avecAValider?y`<kf-a-valider .ctx=${e} .idees=${s}></kf-a-valider>`:x}
      ${Wr(n,t,c).map(t=>y`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`)}
      <kf-tableau .ctx=${e} .tickets=${this.tickets} .couloirs=${o} .statuts=${this.statuts}></kf-tableau>`}});var ys=y`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M4 3l9 5-9 5z" fill="currentColor"></path>
</svg>`,bs=y`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 8.5l3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;function xs(e){return e?H.filter(e=>e!==`idee`):[...H]}E(`kf-mobile`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},aPrendre:{attribute:!1},tickets:{attribute:!1},onglet:{type:String},statuts:{attribute:!1},projetsProposes:{attribute:!1},avecAValider:{attribute:!1}};constructor(){super(),this.visibles=[],this.aPrendre=null,this.tickets=[],this.onglet=`en_cours`,this.statuts=H,this.projetsProposes=null,this.avecAValider=!0}_boutonRapide(e){let{acteur:t,etat:n,actif:r,enEnvoi:i}=this.ctx;if(!t.membreId||!e.assignes.includes(t.membreId))return x;let a=!r||i.has(e.id);return e.statut===`a_faire`&&fr(t,e,`en_cours`)&&!hr(t,e,`en_cours`,n)?y`<button
        type="button"
        class="bouton-rapide go"
        aria-label=${`${w.actions.goLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`en_cours`})}
      >
        ${ys}${w.actions.go}
      </button>`:e.statut===`en_cours`&&fr(t,e,`fait`)?y`<button
        type="button"
        class="bouton-rapide fini"
        aria-label=${`${w.actions.finiLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`fait`})}
      >
        ${bs}${w.actions.fini}
      </button>`:x}_flottant(e){let{ctx:t}=this;if(t.sansCreation)return x;let n=wr(t.acteur,t.etat,H);if(!n.length)return x;let r=n.includes(e)?e:n[0],i=t.acteur.profil===`parent`?w.creation.nouveauTicket:w.creation.jaiUneIdee;return t.modeles&&t.acteur.profil===`parent`?y`<div class="boutons-bas">
        <button
          type="button"
          class="bouton-modeles"
          aria-expanded=${t.menuModeles?`true`:`false`}
          aria-haspopup="dialog"
          data-modeles
          @click=${()=>t.action({type:`modeles`})}
        >
          ${Li}${w.modeles.bouton}
        </button>
        <button
          type="button"
          class="bouton-nouveau"
          data-creer=${r}
          ?disabled=${!t.actif}
          @click=${()=>t.action({type:`creer`,statut:r})}
        >
          ${Ri}${i}
        </button>
      </div>`:y`<button
      type="button"
      class="bouton-flottant"
      data-creer=${r}
      aria-label=${i}
      ?disabled=${!t.actif}
      @click=${()=>t.action({type:`creer`,statut:r})}
    >
      +
    </button>`}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r,glisse:i}=e,a=jr(t,r),o=xs(a).filter(e=>this.statuts.includes(e)),s=o.length?o:[...this.statuts],c=s.includes(this.onglet)?this.onglet:s[0],l=zr(this.tickets),u=l[c],d=`mobile:${c}`,f=null,p=!1;if(i?.cible?.zoneId===d){let e=u.filter(e=>e.id!==i.ticketId);i.cible.index>=e.length?p=!0:f=e[i.cible.index].id}let m=this.visibles.filter(e=>e.statut===`idee`),h=t.projets?.[0]??null;return y`${t.type===`personne`&&!a?vs(e,t,this.projetsProposes):x}
      ${t.type===`projet`?y`<div class="onglets-projets" role="tablist" aria-label=${w.projet.onglets}>
            ${Qr(n).filter(e=>!this.projetsProposes||this.projetsProposes.includes(e.id)).map(n=>y`<button
                type="button"
                role="tab"
                aria-selected=${n.id===h?`true`:`false`}
                @click=${()=>e.action({type:`vue`,vue:{...t,projets:[n.id]}})}
              >
                <span class="pastille" style=${j({background:N(n.couleur)})}></span>${n.nom}
                <span class="nombre-ouverts">${Xr(this.visibles,n.id)}</span>
              </button>`)}
          </div>`:x}
      ${a&&r.profil===`parent`&&this.avecAValider?y`<kf-a-valider .ctx=${e} .idees=${m}></kf-a-valider>`:x}
      ${t.type===`personne`?Wr(n,t,(this.aPrendre??this.visibles).filter(e=>this.statuts.includes(e.statut))).map(t=>y`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`):x}
      ${a&&r.membreId?y`<div class="titre-mes-taches">
            <h2>${w.vues.mesTaches}</h2>
            <span class="mention">${qr(this.aPrendre??this.visibles,r.membreId,this.statuts)}</span>
          </div>`:x}
      <div class="onglets-colonnes" role="tablist" aria-label=${w.mobile.colonnes}>
        ${s.map(t=>{let n=`onglet:${t}`;return y`<button
            type="button"
            role="tab"
            class=${[i?.cible?.zoneId===n?`survolee`:``,i?.zonesInterdites.has(n)?`interdite`:``].join(` `)}
            aria-selected=${t===c?`true`:`false`}
            data-zone=${n}
            data-statut=${t}
            data-couloir=""
            data-onglet
            @click=${()=>e.action({type:`onglet-mobile`,statut:t})}
          >
            <span
              ><span class="pastille" style=${j({background:M[t]})}></span>
              ${w.colonnesCourtes[t]}</span
            >
            <span class="nombre">${l[t].length}</span>
          </button>`})}
      </div>
      <div
        class="liste-mobile"
        role="tabpanel"
        aria-label=${w.colonnes[c]}
        data-zone=${d}
        data-statut=${c}
        data-couloir=""
      >
        ${Y(u,e=>e.id,t=>y`${f===t.id?y`<div class="emplacement" aria-hidden="true"></div>`:x}
            <div class="ligne-mobile">
              <kf-carte .ctx=${e} .ticket=${t} .perso=${!0}></kf-carte>
              ${this._boutonRapide(t)}
            </div>`)}
        ${p?y`<div class="emplacement" aria-hidden="true"></div>`:x}
        ${u.length===0?y`<div class="vide">${w.mobile.vide}</div>`:x}
      </div>
      ${this._flottant(c)}`}}),E(`kf-qui-es-tu`,class extends k{static properties={etat:{attribute:!1},enfants:{type:Boolean},compact:{type:Boolean},etroit:{type:Boolean},choisi:{attribute:!1},minutesRetour:{type:Number},tickets:{attribute:!1}};surChoisir=()=>void 0;constructor(){super(),this.enfants=!1,this.compact=!1,this.etroit=!1,this.choisi=null,this.minutesRetour=2,this.tickets=null}_compact(){let e=[...this.etat.membres.values()].filter(e=>e.role===`enfant`&&!e.archive),t=this.choisi?this.etat.membres.get(this.choisi):void 0;return y`<section class="qui-compact" aria-labelledby="kf-titre-qui-compact">
      <h2 id="kf-titre-qui-compact">${w.ecran.quiEsTu}</h2>
      <div class="rangee-qui" role="radiogroup" aria-labelledby="kf-titre-qui-compact">
        ${e.map(e=>y`<button
            type="button"
            role="radio"
            class="enfant-compact"
            data-membre=${e.id}
            aria-checked=${e.id===this.choisi?`true`:`false`}
            @click=${()=>{e.id!==this.choisi&&this.surChoisir(e.id)}}
          >
            <kf-avatar .membre=${e} .taille=${this.etroit?60:92}></kf-avatar>
            <span class="prenom">${e.prenom}</span>
          </button>`)}
        ${t&&!this.etroit?y`<span class="aide-qui">${w.enfants.quiEsTuAide(t.prenom,this.minutesRetour)}</span>`:x}
      </div>
    </section>`}render(){if(this.compact)return this._compact();let e=[...this.etat.membres.values()].filter(e=>e.role===`enfant`&&!e.archive);if(e.length===0)return y`<div class="bandeau alerte" role="status">${w.ecran.aucunEnfant}</div>`;let t=this.enfants?this.etroit?140:200:128;return y`<section class="qui-es-tu ${this.enfants?`habille`:``}" aria-labelledby="kf-titre-qui">
      <h1 id="kf-titre-qui">${w.ecran.quiEsTu}</h1>
      <div class="enfants">
        ${e.map(e=>y`<button type="button" class="bouton-enfant" data-membre=${e.id} @click=${()=>this.surChoisir(e.id)}>
            <kf-avatar .membre=${e} .taille=${t}></kf-avatar>
            <span class="prenom">${e.prenom}</span>
            <span class="taches">${w.ecran.taches(Jr(this.etat,e.id,this.tickets??void 0))}</span>
          </button>`)}
      </div>
      <span class="note-ecran">${w.ecran.note}</span>
    </section>`}}),E(`kf-vue-projet`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1},statuts:{attribute:!1},projetsProposes:{attribute:!1}};constructor(){super(),this.visibles=[],this.tickets=[],this.statuts=H,this.projetsProposes=null}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=Qr(e).filter(e=>!this.projetsProposes||this.projetsProposes.includes(e.id)),n=this.vue.projets?.[0]??null,r=n?e.projets.get(n):void 0;if(!r)return y`<p class="message-central">${w.projet.aucun}</p>`;let i=Yr(this.tickets),a=i.total?Math.round(i.faits/i.total*100):0,o=N(r.couleur),s=this.vue.regroupement===`personne`?Hr(this.tickets,e,{membres:Lr(this.vue,e),garderVides:!1,complets:!0}):null;return y`<div class="onglets-projets" role="tablist" aria-label=${w.projet.onglets}>
        ${t.map(e=>y`<button
            type="button"
            role="tab"
            aria-selected=${e.id===n?`true`:`false`}
            @click=${()=>this._changer({projets:[e.id]})}
          >
            <span class="pastille" style=${j({background:N(e.couleur)})}></span>${e.nom}
            <span class="nombre-ouverts">${Xr(this.visibles,e.id)}</span>
          </button>`)}
      </div>
      <div class="entete-projet">
        <span class="icone-projet" style=${j({background:o})}
          ><kf-icone .icone=${r.icone} .repli=${[...r.nom][0]??``}></kf-icone
        ></span>
        <div>
          <h2>${r.nom}${r.archive?y` <span class="mention">${w.carte.archive}</span>`:x}</h2>
          <span class="mention">${w.projet.resume(i.total,i.idees)}</span>
        </div>
        <div class="avancement">
          <span class="mention">${w.projet.avancement} · ${w.projet.faits(i.faits,i.total)}</span>
          <span
            class="barre"
            role="progressbar"
            aria-label=${w.projet.avancement}
            aria-valuemin="0"
            aria-valuemax=${i.total}
            aria-valuenow=${i.faits}
            ><span style=${j({width:`${a}%`})}></span
          ></span>
        </div>
        <span class="espace"></span>
        <span class="etiquette-filtre">${w.filtres.couloirs}</span>
        <div class="segment">
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`false`:`true`}
            @click=${()=>this._changer({regroupement:`aucun`})}
          >
            ${w.filtres.aucun}
          </button>
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`true`:`false`}
            @click=${()=>this._changer({regroupement:`personne`})}
          >
            ${w.filtres.parPersonne}
          </button>
        </div>
      </div>
      <kf-tableau
        .ctx=${this.ctx}
        .tickets=${this.tickets}
        .couloirs=${s}
        .statuts=${this.statuts}
      ></kf-tableau>`}});function Ss(e,t){return!e.echeance||e.statut===`fait`||e.statut===`idee`?null:rt(e,t)?{texte:w.enfants.reperes.enRetard,retard:!0}:e.echeance.date===et(t)&&(e.echeance.heure??``)>=`17:00`?{texte:w.enfants.reperes.ceSoir,retard:!1}:{texte:ut(e.echeance.date,t),retard:!1}}E(`kf-carte-enfant`,class extends k{static properties={ctx:{attribute:!1},ticket:{attribute:!1},membreCouloir:{attribute:!1},prendre:{type:Boolean},ligne:{type:Boolean},preneurUnique:{attribute:!1}};constructor(){super(),this.membreCouloir=null,this.prendre=!1,this.ligne=!1,this.preneurUnique=null}_ouvrir(e){e.target.closest(`button`)||this.ctx.action({type:`apercu`,ticketId:this.ticket.id})}_touche(e){e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),this.ctx.action({type:`apercu`,ticketId:this.ticket.id}))}_picto(e){let t=this.ticket,n=this.ctx.etat.projets.get(t.projet),r=`color-mix(in srgb, ${N(n?.couleur)} 18%, var(--kf-surface))`,i=P(t.picto),a=i===`emoji`?t.picto:i===`mdi`&&t.picto?y`<kf-icone .icone=${t.picto} .repli=${`•`}></kf-icone>`:n?y`<kf-icone .icone=${n.icone} .repli=${`•`}></kf-icone>`:`•`;return y`<span class="picto-enfant-cadre">
      <span class="picto-enfant" aria-hidden="true" style=${j({background:r})}>${a}</span>
      ${e===`etoile`&&t.statut!==`idee`?y`<span class="coin-etoile" role="img" aria-label=${w.enfants.reperes.etoile} title=${w.enfants.reperes.etoile}
            >${W(this.prendre?28:22)}</span
          >`:x}
    </span>`}_reperes(e){let t=this.ticket,n=w.enfants.reperes,{etat:r,maintenant:i}=this.ctx,a=Ss(t,i),o=this.membreCouloir===null?[]:t.assignes.filter(e=>e!==this.membreCouloir).map(e=>r.membres.get(e)?.prenom).filter(e=>!!e),s=[t.recurrence_id?y`<span class="puce-enfant recurrente" role="img" aria-label=${n.recurrente} title=${n.recurrente}
            >${Ni()}</span
          >`:x,a?y`<span class="puce-enfant ${a.retard?`retard`:``}">${ji()}${a.texte}</span>`:x,this.prendre&&e===`etoile`?y`<span class="puce-enfant plus-etoile">${W(16)}${n.plusUneEtoile}</span>`:x,e===`epingle`&&t.statut!==`idee`&&t.statut!==`fait`?y`<span class="puce-enfant epingle">${Ai()}${n.epingle}</span>`:x,t.envie?y`<span class="puce-enfant prix-envie" role="img" aria-label=${n.prixEnvieLong(t.envie.prix)}
            >${n.prixEnvie(t.envie.prix)}</span
          >`:x,t.envie?.etat===`reservee`&&t.statut===`idee`?y`<span class="puce-enfant demandee">${Mi()}${n.demandee}</span>`:x,o.length?y`<span class="puce-enfant">${n.avec(o.join(`, `))}</span>`:x].filter(e=>e!==x);return s.length?y`<span class="reperes-enfant">${s}</span>`:x}_bouton(){return y`${this._action()}${this._pasMoi()}`}_action(){let{acteur:e,etat:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket,a=this.membreCouloir;if(a===null)return x;let o=yi(e,i,t,a),s=w.enfants.actions,c=!n||r.has(i.id);return o?o.bloquee?y`<button type="button" class="action-enfant bloquee" aria-disabled="true" data-action=${o.type}>
            ${Pi()}${s.bloquee}
          </button>`:y`<button
            type="button"
            class="action-enfant ${o.type}"
            data-action=${o.type}
            ?disabled=${c}
            @click=${()=>this.ctx.action({type:`deplacer`,ticketId:i.id,statut:o.statut,...o.type===`finir`?{felicitation:a}:{}})}
          >
            ${o.type===`finir`?Ei():Ti()}${s[o.type]}
          </button>`:x}_pasMoi(){let{acteur:e,actif:t,enEnvoi:n}=this.ctx,r=this.ticket,i=this.membreCouloir;if(i===null)return x;let a=w.enfants.actions,o=!t||n.has(r.id);return bi(e,r,i)?y`<button
          type="button"
          class="pas-moi"
          aria-label=${a.pasMoiLong}
          ?disabled=${o}
          @click=${()=>this.ctx.action({type:`rendre`,ticketId:r.id})}
        >
          ${Di()}${a.pasMoi}
        </button>`:x}_preneurs(){let{acteur:e,etat:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket,a=_i(e,i,t),o=this.preneurUnique,s=o===null?a:a.filter(e=>e.id===o);if(!s.length)return x;let c=w.enfants.prendre,l=e.profil===`parent`;return o===null?y`<span class="preneurs">
      <span class="c-est-moi">${c.cestMoi}</span>
      ${s.map(a=>{let o=vi(e,i,t,a.id);return y`<button
          type="button"
          class="preneur ${o?`bloque`:``}"
          data-membre=${a.id}
          aria-label=${l?c.confier(a.prenom):c.sOccupe(a.prenom)}
          aria-disabled=${o?`true`:`false`}
          title=${a.prenom}
          ?disabled=${!n||r.has(i.id)}
          @click=${()=>this.ctx.action({type:`prendre-pour`,ticketId:i.id,membreId:a.id})}
        >
          <kf-avatar .membre=${a} .taille=${54}></kf-avatar>
        </button>`})}
    </span>`:this._cestMoi(s[0])}_cestMoi(e){let{acteur:t,etat:n,actif:r,enEnvoi:i}=this.ctx,a=this.ticket,o=vi(t,a,n,e.id);return y`<button
      type="button"
      class="preneur unique ${o?`bloque`:``}"
      data-membre=${e.id}
      aria-disabled=${o?`true`:`false`}
      style=${j({borderColor:N(e.couleur)})}
      ?disabled=${!r||i.has(a.id)}
      @click=${()=>this.ctx.action({type:`prendre-pour`,ticketId:a.id,membreId:e.id})}
    >
      <kf-avatar .membre=${e} .taille=${40}></kf-avatar>${w.unEnfant.cestMoi}
    </button>`}_reperesLigne(e){let t=this.ticket,n=w.enfants.reperes,r=w.unEnfant.etats[t.statut],i=Ss(t,this.ctx.maintenant),a=t.assignes.filter(e=>e!==this.membreCouloir).map(e=>this.ctx.etat.membres.get(e)?.prenom).filter(e=>!!e);return y`<span class="reperes-enfant">
      ${r?y`<span class="puce-enfant etat-ligne ${t.statut} ${i?.retard?`retard`:``}"
            >${t.statut===`en_cours`?Ti():t.statut===`en_attente`?Mi():ji()}${i?`${r} · ${i.texte}`:r}</span
          >`:x}
      ${e===`epingle`?y`<span class="puce-enfant epingle">${Ai()}${n.epingle}</span>`:x}
      ${t.recurrence_id?y`<span class="puce-enfant recurrente" role="img" aria-label=${n.recurrente} title=${n.recurrente}
            >${Ni()}</span
          >`:x}
      ${a.length?y`<span class="puce-enfant">${n.avec(a.join(`, `))}</span>`:x}
    </span>`}render(){let e=this.ticket,t=us(e,this.ctx.etat),n=[`carte-enfant`,e.statut===`idee`?`idee`:``,e.statut===`fait`?`faite`:``,this.prendre?`a-prendre`:``,this.ligne?`ligne-enfant`:``,this.ctx.enEnvoi.has(e.id)?`envoi`:``].filter(Boolean).join(` `);return this.ligne?y`<article
        class=${n}
        tabindex="0"
        data-carte-enfant
        data-ticket=${e.id}
        data-statut=${e.statut}
        @click=${this._ouvrir}
        @keydown=${this._touche}
      >
        ${this._picto(t)}
        <span class="corps-carte-enfant">
          <span class="titre-enfant">${e.titre}</span>
          ${this._reperesLigne(t)}
        </span>
        ${this._pasMoi()}${this._action()}
      </article>`:y`<article
      class=${n}
      tabindex="0"
      data-carte-enfant
      data-ticket=${e.id}
      @click=${this._ouvrir}
      @keydown=${this._touche}
    >
      <span class="tete-carte-enfant">
        ${this._picto(t)}
        <span class="corps-carte-enfant">
          <span class="titre-enfant">${e.titre}</span>
          ${this._reperes(t)}
        </span>
      </span>
      ${this.prendre?this._preneurs():this._bouton()}
    </article>`}});var Cs=4e3;function ws(){try{return typeof matchMedia==`function`&&matchMedia(`(prefers-reduced-motion: reduce)`).matches}catch{return!1}}E(`kf-felicitation`,class extends k{static properties={felicitation:{attribute:!1}};constructor(){super(),this.felicitation=null}render(){let e=this.felicitation,t=e!==null&&!ws();return y`<span class="zone-felicitation" role="status" aria-live="polite"
      >${e?y`<span class="felicitation ${t?`animee`:``}" data-numero=${e.numero}
            >${e.etoile?w.enfants.felicitation.etoile:w.enfants.felicitation.sansEtoile}${t?y`<span class="etincelles" aria-hidden="true"
                  ><span>${W(18)}</span><span>${W(14)}</span><span>${W(18)}</span></span
                >`:x}</span
          >`:x}</span
    >`}}),E(`kf-tirelire`,class extends k{static properties={ctx:{attribute:!1},membre:{attribute:!1}};constructor(){super(),this.membre=null}render(){let e=w.enfants.etoiles,{etat:t,acteur:n,maintenant:r}=this.ctx,i=this.membre,a=i?Bo(n,t,i.id):null;if(!i||!a)return x;let o=t.reglages.prix_envie,s=J(a),c=Fo(a),l=Lo(a,o),u=Er(n,t.reglages);return y`<section class="tirelire" aria-label=${e.tirelireRegion} data-membre=${i.id}>
      <span class="cadre-cochon">${Ii(54)}</span>
      <span class="tirelire-chiffres">
        <span class="tirelire-de">${e.tirelire(i.prenom)}</span>
        <span class="tirelire-total"
          >${s}<span role="img" aria-label=${e.etoiles}>${W(40)}</span></span
        >
        <span class="tirelire-semaine">${e.semaine(Io(a,r))}</span>
        ${c?y`<span class="tirelire-reserve">${e.misesDeCote(c)}</span>`:x}
      </span>
      ${u?y`<span class="tirelire-envie">
            <button
              type="button"
              class="bouton-envie ${l?`manque`:``}"
              aria-label=${e.proposerLabel(o,l)}
              @click=${()=>this.ctx.action({type:`mes-etoiles`,membreId:i.id})}
            >
              <span class="libelle-envie">${Fi()}${e.proposer}</span>
              <span class="rangee-etoiles" aria-hidden="true">${Ro(a,o).map(e=>W(22,e))}</span>
            </button>
            <span class="gratuit">${e.gratuit}</span>
          </span>`:x}
    </section>`}}),E(`kf-vue-enfants`,class extends k{static properties={ctx:{attribute:!1},tickets:{attribute:!1},enfants:{attribute:!1},choisi:{attribute:!1},ecranPartage:{type:Boolean},felicitations:{attribute:!1},statuts:{attribute:!1},minutesRetour:{type:Number},_pauseDepliee:{state:!0},_couloirEtroit:{state:!0}};constructor(){super(),this.tickets=[],this.enfants=[],this.choisi=null,this.ecranPartage=!1,this.felicitations=/* @__PURE__ */ new Map,this.statuts=H,this.minutesRetour=2,this._pauseDepliee=!1,this._couloirEtroit=null}willUpdate(e){e.has(`choisi`)&&e.get(`choisi`)!==void 0&&(this._pauseDepliee=!1)}_haut(){let{ctx:e}=this,t=this.choisi?e.etat.membres.get(this.choisi)??null:null,n=this.ecranPartage?y`<kf-qui-es-tu
          .etat=${e.etat}
          .compact=${!0}
          .etroit=${e.etroit}
          .choisi=${this.choisi}
          .minutesRetour=${this.minutesRetour}
          .surChoisir=${t=>e.action({type:`choisir-enfant`,membreId:t})}
        ></kf-qui-es-tu>`:x,r=t&&e.etat.reglages.etoiles_actives!==!1?y`<kf-tirelire .ctx=${e} .membre=${t}></kf-tirelire>`:x;return n===x&&r===x?x:y`<div class="haut-enfants">${n}${r}</div>`}_aPrendre(){let e=w.enfants.prendre,t=gi(this.ctx.etat,this.tickets).filter(e=>this.statuts.includes(e.statut));return y`<section class="a-prendre-enfants" aria-labelledby="kf-titre-a-prendre-enfants">
      <div class="tete-a-prendre">
        <h2 id="kf-titre-a-prendre-enfants">${e.titre}</h2>
        <span class="aide-a-prendre">${e.aide}</span>
      </div>
      ${t.length===0?y`<span class="tout-est-pris">${e.vide}</span>`:y`<div class="grille-a-prendre">
            ${Y(t,e=>e.id,e=>y`<kf-carte-enfant .ctx=${this.ctx} .ticket=${e} .prendre=${!0}></kf-carte-enfant>`)}
          </div>`}
    </section>`}_teteCouloir(e){let{ctx:t}=this,n=N(e.couleur),r=Gr(t.etat,e.id),i=Bo(t.acteur,t.etat,e.id),a=w.enfants;return y`<div class="tete-couloir-enfant" role="rowheader">
      <span class="qui-couloir">
        <kf-avatar .membre=${e} .taille=${t.etroit?56:76}></kf-avatar>
        <span class="prenom-couloir">${e.prenom}</span>
      </span>
      ${r?y`<span class="jauge ${r.atteint?`pleine`:``}" role="img" aria-label=${a.jauge(r.n,r.limite)}>
            ${Array.from({length:r.limite},(e,t)=>y`<span
                  class="case-jauge"
                  style=${j({borderColor:n,background:t<r.n?n:`var(--kf-surface)`})}
                ></span>`)}<span class="jauge-texte">${a.jaugeCourte(r.n,r.limite)}</span>
          </span>`:x}
      ${i?y`<button
            type="button"
            class="pastille-etoiles"
            data-membre=${e.id}
            aria-label=${a.etoiles.pastille(J(i))}
            @click=${()=>t.action({type:`mes-etoiles`,membreId:e.id})}
          >
            ${W(26)}${J(i)}
          </button>`:x}
      <kf-felicitation .felicitation=${this.felicitations.get(e.id)??null}></kf-felicitation>
    </div>`}_cellule(e,t,n,r,i=!0){return r?y`<div class="cellule-enfant repliee" role="cell"></div>`:y`<div class="cellule-enfant" role=${i?`cell`:x} data-statut=${t}>
      ${Y(n,e=>e.id,t=>y`<kf-carte-enfant .ctx=${this.ctx} .ticket=${t} .membreCouloir=${e.id}></kf-carte-enfant>`)}
    </div>`}_enteteColonne(e,t,n,r=!1){let i=w.enfants.colonnes[e],a=y`<span class="icone-colonne" style=${j({background:M[e]})}
      >${wi(e)}</span
    >`;return n?y`<span role="columnheader" class="colonne-enfant repliee">
        <button
          type="button"
          class="deplier-pause"
          aria-expanded="false"
          aria-label=${w.enfants.deplierPause(t)}
          title=${i}
          @click=${()=>this._pauseDepliee=!0}
        >
          ${a}<span class="nombre">${t}</span>
        </button>
      </span>`:r?y`<span role="columnheader" class="colonne-enfant" data-statut=${e}>
        <button
          type="button"
          class="replier-pause"
          aria-expanded="true"
          aria-label=${w.enfants.replierPause}
          title=${w.enfants.replierPause}
          @click=${()=>this._pauseDepliee=!1}
        >
          ${a}${i}
        </button>
      </span>`:y`<span role="columnheader" class="colonne-enfant" data-statut=${e}>${a}${i}</span>`}_grille(){let e=fi(this.enfants,this.choisi).map(e=>({m:e,tickets:pi(this.tickets,e.id)})),t=e.flatMap(e=>e.tickets),n=xi(t),r=n&&!this._pauseDepliee,i=t.filter(e=>e.statut===`en_attente`).length,a={gridTemplateColumns:`170px ${this.statuts.map(e=>e===`en_attente`&&r?`56px`:`minmax(0, 1fr)`).join(` `)}`};return y`<div class="defile-horizontal" data-defile>
      <div class="tableau-enfants" role="table" aria-label=${w.enfants.titre}>
        <div class="ligne-colonnes-enfants" role="row" style=${j(a)}>
          <span role="columnheader"></span>
          ${this.statuts.map(e=>this._enteteColonne(e,e===`en_attente`?i:0,e===`en_attente`&&r,e===`en_attente`&&n&&this._pauseDepliee))}
        </div>
        ${Y(e,e=>e.m.id,({m:e,tickets:t})=>{let n=zr(t),i=N(e.couleur),o=e.id===this.choisi;return y`<div
              class="couloir-enfant ${o?`choisi`:``}"
              role="row"
              aria-label=${e.prenom}
              data-membre=${e.id}
              style=${j({...a,background:`color-mix(in srgb, ${i} 10%, var(--kf-surface))`,borderColor:o?i:`transparent`})}
            >
              ${this._teteCouloir(e)}
              ${this.statuts.map(t=>this._cellule(e,t,n[t],t===`en_attente`&&r))}
            </div>`})}
      </div>
    </div>`}_etroit(){let{ctx:e}=this,t=e.acteur.profil===`parent`,n=(t?this._couloirEtroit:this.choisi)??this.enfants.find(e=>e.id===this.choisi)?.id??this.enfants[0]?.id??null,r=this.enfants.find(e=>e.id===n)??this.enfants[0],i=t&&this.enfants.length>1?y`<div class="rangee-qui" role="radiogroup" aria-label=${w.enfants.titre}>
            ${this.enfants.map(e=>y`<button
                type="button"
                role="radio"
                class="enfant-compact"
                data-membre=${e.id}
                aria-checked=${e.id===r?.id?`true`:`false`}
                @click=${()=>this._couloirEtroit=e.id}
              >
                <kf-avatar .membre=${e} .taille=${56}></kf-avatar>
                <span class="prenom">${e.prenom}</span>
              </button>`)}
          </div>`:x;if(!r)return y`${this._haut()}${this._aPrendre()}`;let a=zr(pi(this.tickets,r.id)),o=N(r.couleur);return y`${this._haut()}${i}${this._aPrendre()}
      <section
        class="couloir-enfant etroit choisi"
        aria-label=${r.prenom}
        data-membre=${r.id}
        style=${j({background:`color-mix(in srgb, ${o} 10%, var(--kf-surface))`,borderColor:o})}
      >
        ${this._teteCouloir(r)}
        ${this.statuts.filter(e=>e!==`en_attente`||a[e].length>0).map(e=>y`<div class="colonne-etroite" data-statut=${e}>
            <h3 class="colonne-enfant">
              <span class="icone-colonne" style=${j({background:M[e]})}>${wi(e)}</span
              >${w.enfants.colonnes[e]}<span class="nombre">${a[e].length}</span>
            </h3>
            ${this._cellule(r,e,a[e],!1,!1)}
          </div>`)}
      </section>`}render(){return this.ctx.etroit?this._etroit():y`${this._haut()}${this._aPrendre()}${this._grille()}`}});var Ts=[{picto:`📖`,titre:`Une histoire en plus ce soir`},{picto:`🍨`,titre:`Choisir le dessert`},{picto:`🎬`,titre:`Choisir le film du vendredi`},{picto:`🛝`,titre:`Sortie au parc avec papa ou maman`}],Es=`quotidien`,Ds=[{picto:`🎲`,mot:`Jouer`,projet:`quotidien`},{picto:`🌳`,mot:`Sortir`,projet:`quotidien`},{picto:`🍰`,mot:`Manger`,projet:`quotidien`},{picto:`🎬`,mot:`Un film`,projet:`quotidien`},{picto:`🖍️`,mot:`Dessiner`,projet:`quotidien`},{picto:`🐾`,mot:`Un animal`,projet:`quotidien`},{picto:`🏠`,mot:`La maison`,projet:`maison`},{picto:`✨`,mot:`Autre chose`,projet:`quotidien`}];E(`kf-idee-enfant`,class extends k{static properties={ctx:{attribute:!1},membre:{attribute:!1},envie:{type:Boolean},_etape:{state:!0},_tuile:{state:!0},_texte:{state:!0},_envoi:{state:!0},_erreur:{state:!0},_manque:{state:!0}};envoyerIdee=()=>Promise.resolve();envoyerEnvie=()=>Promise.resolve();surFermer=()=>void 0;constructor(){super(),this.envie=!1,this._etape=1,this._tuile=null,this._texte=``,this._envoi=!1,this._erreur=null,this._manque=null}_recommencer(){this._etape=1,this._tuile=null,this._texte=``,this._erreur=null,this._manque=null}_choisir(e){this._tuile=e,this._erreur=null,this._manque=null,this._etape=2}_champs(){let e=this._tuile;if(!e)return null;let t=this._texte.trim().slice(0,200)||e.mot,n=Vo(this.ctx.etat,this.envie?Es:e.projet);return{titre:t,picto:e.picto,projet:n}}async _envoyer(){let e=this._champs();if(e&&!this._envoi){this._envoi=!0,this._erreur=null,this._manque=null;try{this.envie?await this.envoyerEnvie(e):await this.envoyerIdee({...e,statut:`idee`,assignes:[this.membre.id]}),this._etape=3}catch(e){let t=Je(e);t===null?this._erreur=Xe(e,!1).texte:this._manque=t}finally{this._envoi=!1}}}_etapes(){let e=w.enfants.idee;return y`<span class="etapes-idee" role="img" aria-label=${e.etape(this._etape,e.etapes[this._etape-1])}>
      ${[1,2,3].map(e=>y`<span class="point-etape ${e<=this._etape?`fait`:``}"></span>`)}
    </span>`}_prix(){let{etat:e,acteur:t}=this.ctx,n=e.reglages.prix_envie,r=Bo(t,e,this.membre.id);return{prix:n,manque:this._manque??Lo(r,n),rangee:Ro(r,n)}}_rangeeManque(e,t){return y`<span class="manque-envie" role="img" aria-label=${w.enfants.idee.manque(e)}>
      ${t.map(e=>W(34,e))}
    </span>`}_etape1(){let e=w.enfants.idee;return y`<h2 id="kf-titre-etape-idee">${this.envie?e.pourQuoiEnvie:e.pourQuoi}</h2>
      <div class="tuiles-idee" role="group" aria-labelledby="kf-titre-etape-idee">
        ${Ds.map(e=>y`<button type="button" class="tuile-idee" data-picto=${e.picto} @click=${()=>this._choisir(e)}>
            <span class="picto-tuile" aria-hidden="true">${e.picto}</span>
            <span class="mot-tuile">${e.mot}</span>
          </button>`)}
      </div>`}_etape2(){let e=w.enfants.idee,t=this._tuile,n=this._champs(),r=this.envie?this._prix():null,i=N(this.membre.couleur);return y`<h2 id="kf-titre-etape-idee">${e.raconter}</h2>
      <div class="raconter-idee">
        <label class="champ-idee">
          <span>${e.ecrire}</span>
          <input
            class="champ"
            name="titre-idee"
            maxlength=${200}
            .value=${I(this._texte)}
            @input=${e=>this._texte=e.target.value}
          />
        </label>
        <div class="apercu-idee" style=${j({borderColor:i})}>
          <span class="picto-tuile" aria-hidden="true">${t.picto}</span>
          <span class="titre-enfant">${n.titre}</span>
          <kf-avatar .membre=${this.membre} .taille=${44}></kf-avatar>
        </div>
        <span class="aide-idee">${e.pasOblige}</span>
        ${this._erreur?y`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:x}
        ${r&&r.manque>0?this._rangeeManque(r.manque,r.rangee):y`<button type="button" class="envoyer-idee" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>void this._envoyer()}>
              ${this._envoi?e.envoi:e.envoyer}
            </button>`}
        <button type="button" class="bouton retour-idee" @click=${()=>this._recommencer()}>${e.retour}</button>
      </div>`}_etape3(){let e=w.enfants.idee;return y`<div class="idee-partie" role="status">
      <span class="picto-tuile" aria-hidden="true">${this._tuile?.picto??`✨`}</span>
      <h2>${this.envie?e.partieEnvie:e.partie}</h2>
      <p>
        ${this.envie?y`<span class="puce-enfant demandee">${Mi()}${w.enfants.reperes.demandee}</span>`:e.regarder}
      </p>
      <div class="boutons-idee">
        ${this.envie?x:y`<button type="button" class="bouton une-autre" @click=${()=>this._recommencer()}>${e.uneAutre}</button>`}
        <button type="button" class="bouton primaire" @click=${()=>this.surFermer()}>${e.retourTableau}</button>
      </div>
    </div>`}render(){let e=w.enfants.idee,t=this.envie?this._prix():null;return y`<section class="idee-enfant" aria-labelledby="kf-titre-idee">
      <div class="tete-idee">
        <button type="button" class="bouton fermer-idee" @click=${()=>this.surFermer()}>✕ ${e.fermer}</button>
        <h1 id="kf-titre-idee">${this.envie?e.titreEnvie:e.titre}</h1>
        ${t?y`<span class="puce-enfant prix-envie">${W(16)}${e.prix(t.prix)}</span>`:x}
        <span class="espace"></span>
        ${this._etapes()}
      </div>
      ${this._etape===1?this._etape1():this._etape===2?this._etape2():this._etape3()}
    </section>`}});function Os(e,t,n){let r=Math.max(1,n),i=e+t;return Math.min(40,Math.max(r,Math.ceil((i+1)/r)*r))}E(`kf-mes-etoiles`,class extends k{static properties={ctx:{attribute:!1},membre:{attribute:!1},enfants:{attribute:!1},_envoi:{state:!0},_erreur:{state:!0}};envoyerEnvie=()=>Promise.resolve();surRetour=()=>void 0;surChoisir=()=>void 0;surAutreEnvie=()=>void 0;constructor(){super(),this.enfants=[],this._envoi=!1,this._erreur=null}async _jeLaVeux(e){if(!this._envoi){this._envoi=!0,this._erreur=null;try{await this.envoyerEnvie({titre:e.titre,picto:e.picto,projet:Vo(this.ctx.etat,Es)})}catch(e){let t=Je(e);this._erreur=t===null?Xe(e,!1).texte:w.enfants.mesEtoiles.insuffisantes(t)}finally{this._envoi=!1}}}_grille(e,t,n){let r=w.enfants.mesEtoiles,i=Os(e,t,n);return y`<span class="grille-etoiles" role="img" aria-label=${r.grille(e,t)}>
      ${Array.from({length:i},(n,r)=>y`<span class="case-etoile ${r<e?`pleine`:r<e+t?`reservee`:`libre`}"
          >${W(26,r<e+t)}</span
        >`)}
    </span>`}_envie(e,t,n){let r=w.enfants.mesEtoiles,{etat:i,acteur:a}=this.ctx,o=Bo(a,i,this.membre.id),s=Wo(i,this.membre.id,e.titre),c=Lo(o,n),l;return l=s?y`<span class="puce-enfant demandee">${Mi()}${w.enfants.reperes.demandee}</span>`:t?c>0?y`<span class="manque-envie" role="img" aria-label=${r.encore(c)}
          >${Ro(o,n).map(e=>W(24,e))}</span
        ><span class="encore">${r.encore(c)}</span>`:y`<button
        type="button"
        class="je-la-veux"
        ?disabled=${this._envoi||!this.ctx.actif}
        @click=${()=>void this._jeLaVeux(e)}
      >
        ${Fi()}${r.jeLaVeux}
      </button>`:x,y`<div class="envie-suggeree" data-envie=${e.titre}>
      <span class="picto-enfant" aria-hidden="true">${e.picto}</span>
      <span class="corps-carte-enfant">
        <span class="titre-enfant">${e.titre}</span>
        <span class="puce-enfant prix-envie">${W(16)}${r.prix(n)}</span>
      </span>
      <span class="action-envie">${l}</span>
    </div>`}render(){let e=w.enfants.mesEtoiles,{etat:t,acteur:n,maintenant:r}=this.ctx,i=n.profil===`parent`,a=Er(n,t.reglages)&&n.membreId===this.membre.id,o=Bo(n,t,this.membre.id),s=t.reglages.prix_envie,c=J(o),l=Fo(o);return y`<section class="mes-etoiles" aria-labelledby="kf-titre-mes-etoiles">
      <div class="tete-idee">
        <button type="button" class="bouton" @click=${()=>this.surRetour()}>← ${e.retour}</button>
        <h1 id="kf-titre-mes-etoiles">${i?e.titreDe(this.membre.prenom):e.titre}</h1>
      </div>
      ${i&&this.enfants.length>1?y`<div class="rangee-qui" role="radiogroup" aria-label=${e.choisir}>
            ${this.enfants.map(e=>y`<button
                type="button"
                role="radio"
                class="enfant-compact"
                data-membre=${e.id}
                aria-checked=${e.id===this.membre.id?`true`:`false`}
                @click=${()=>this.surChoisir(e.id)}
              >
                <kf-avatar .membre=${e} .taille=${56}></kf-avatar><span class="prenom">${e.prenom}</span>
              </button>`)}
          </div>`:x}
      <div class="tirelire grande">
        <span class="cadre-cochon">${Ii(54)}</span>
        <span class="tirelire-chiffres">
          <span class="tirelire-de">${w.enfants.etoiles.tirelire(this.membre.prenom)}</span>
          <span class="tirelire-total">${c}<span role="img" aria-label=${w.enfants.etoiles.etoiles}>${W(40)}</span></span>
          <span class="tirelire-semaine">${e.semaine(Io(o,r))}</span>
          ${l?y`<span class="tirelire-reserve">${e.reserve(l)}</span>`:x}
        </span>
        ${this._grille(c,l,s)}
      </div>
      <section class="comment-gagner" aria-labelledby="kf-titre-gagner">
        <h2 id="kf-titre-gagner">${e.commentGagner}</h2>
        <span class="regle-etoile">${W(22)}${e.regleCoup}</span>
        <span class="regle-etoile">${Ai(20)}${e.regleOblig}</span>
      </section>
      <section class="envies" aria-labelledby="kf-titre-envies">
        <h2 id="kf-titre-envies">${e.proposer}</h2>
        ${i?y`<span class="aide">${e.parentSansBouton}</span>`:x}
        ${this._erreur?y`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:x}
        <div class="liste-envies">${Ts.map(e=>this._envie(e,a,s))}</div>
        ${a?y`<button type="button" class="bouton autre-envie" @click=${()=>this.surAutreEnvie()}>
              ${Fi()}${e.autre}
            </button>`:x}
      </section>
    </section>`}});var ks=class{envoyer;notifier;changement;_surcouches=/* @__PURE__ */ new Map;_enEnvoi=/* @__PURE__ */ new Set;constructor(e,t,n){this.envoyer=e,this.notifier=t,this.changement=n}get surcouches(){return this._surcouches}get enEnvoi(){return this._enEnvoi}async deplacer(e){let t=e.ticket.id;return!this._enEnvoi.has(t)&&(this._surcouches.set(t,{statut:e.statut,ordre:e.ordre??2**53-1}),this._executer(t,()=>this.envoyer(e),!0))}action(e,t){return this._enEnvoi.has(e)?Promise.resolve(!1):this._executer(e,t,!1)}annulerSurcouches(){this._surcouches.size!==0&&(this._surcouches.clear(),this.changement())}async _executer(e,t,n){this._enEnvoi.add(e),this.changement();let r=!1,i=null;try{await t(),r=!0}catch(e){i=e}return this._surcouches.delete(e),this._enEnvoi.delete(e),this.changement(),r||this.notifier(Xe(i,n),i),r}};function As(e,t){if(t.size===0)return e;let n=new Map(e);for(let[e,r]of t){let t=n.get(e);t&&n.set(e,{...t,statut:r.statut,ordre:r.ordre})}return n}var js=12e4,Ms=class{surRetour;horloge;delai;_enfant=null;_minuterie=null;constructor(e,t=We,n=js){this.surRetour=e,this.horloge=t,this.delai=n}get enfantChoisi(){return this._enfant}choisir(e){this._enfant=e,this.activite()}oublier(){this._arreterMinuterie(),this._enfant!==null&&(this._enfant=null,this.surRetour())}activite(){let e=this.delai;this._enfant!==null&&e!==null&&(this._arreterMinuterie(),this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this.oublier()},e))}verifier(e){if(this._enfant===null)return;let t=e.membres.get(this._enfant);(!t||t.role!==`enfant`||t.archive)&&this.oublier()}arreter(){this._arreterMinuterie()}_arreterMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}};function Ns(e,t){if(e.length===0)return;let n=Math.max(0,Math.min(t,e.length));return n===0?e[0]-1:n===e.length?e[e.length-1]+1:(e[n-1]+e[n])/2}var Ps=(e,t,n)=>t>=e.left&&t<=e.right&&n>=e.top&&n<=e.bottom;function Fs(e,t){if(e.onglet)return e.cartes.length;let n=e.cartes.findIndex(e=>t<(e.rect.top+e.rect.bottom)/2);return n===-1?e.cartes.length:n}function Is(e,t,n,r){let i=[...e].sort((e,t)=>Number(!!t.onglet)-Number(!!e.onglet)).find(e=>Ps(e.rect,t,n));return!i||!i.autorisee||!i.onglet&&i.couloir!==r?null:{zone:i,index:Fs(i,n)}}var X={nom:`repos`},Ls=(e,t,n,r)=>Math.hypot(n-e,r-t);function Rs(e,t){switch(e.nom){case`repos`:return t.type===`bas`?t.pointeur===`doigt`?{etat:{nom:`arme_doigt`,x0:t.x,y0:t.y},effet:`armer_minuterie`}:{etat:{nom:`arme_souris`,x0:t.x,y0:t.y},effet:`aucun`}:{etat:e,effet:`aucun`};case`arme_souris`:return t.type===`deplace`?Ls(e.x0,e.y0,t.x,t.y)>4?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`demarrer`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:X,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:X,effet:`abandon`}:{etat:e,effet:`aucun`};case`arme_doigt`:return t.type===`minuterie`?{etat:{nom:`glisse`,x:e.x0,y:e.y0},effet:`demarrer`}:t.type===`deplace`?Ls(e.x0,e.y0,t.x,t.y)>8?{etat:X,effet:`abandon`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:X,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:X,effet:`abandon`}:{etat:e,effet:`aucun`};case`glisse`:return t.type===`deplace`?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`suivre`}:t.type===`haut`?{etat:X,effet:`deposer`}:t.type===`echap`||t.type===`annule`?{etat:X,effet:`retour`}:{etat:e,effet:`aucun`}}}var zs=12,Bs=e=>({left:e.left,top:e.top,right:e.right,bottom:e.bottom}),Vs=class{hote;options;_etat=X;_ticket=null;_couloir=``;_carte=null;_pointeurId=null;_minuterie=null;_zones=[];_fantome=null;_decalage={x:0,y:0};_dernier={x:0,y:0};_defilement=null;_animation=null;_clicIgnore=null;_ticketClicIgnore=null;constructor(e,t){this.hote=e,this.options=t,e.addController(this)}get ticketGlisse(){return this._etat.nom===`glisse`?this._ticket:null}hostConnected(){this.hote.addEventListener(`pointerdown`,this._surBas),this.hote.addEventListener(`touchmove`,this._surToucher,{passive:!1})}hostDisconnected(){this.hote.removeEventListener(`pointerdown`,this._surBas),this.hote.removeEventListener(`touchmove`,this._surToucher),this.annuler(),this._finIgnorerClic()}annuler(){this._etat.nom!==`repos`&&this._appliquer({type:`annule`})}_surBas=e=>{if(this._etat.nom!==`repos`||e.pointerType===`mouse`&&e.button!==0)return;let t=e.composedPath(),n=null;for(let e of t)if(e instanceof HTMLElement){if(e.matches(`button, a, input, select, textarea, [data-sans-glisser]`))return;if(e.dataset.carte!==void 0){n=e;break}}if(!n||!n.hasAttribute(`data-glisser`)||!n.dataset.ticket)return;this._ticket=n.dataset.ticket,this._couloir=n.dataset.couloir??``,this._carte=n,this._pointeurId=e.pointerId;let r=e.pointerType===`touch`?`doigt`:e.pointerType===`pen`?`stylet`:`souris`;this._dernier={x:e.clientX,y:e.clientY},this._ecouter(!0),this._appliquer({type:`bas`,x:e.clientX,y:e.clientY,pointeur:r})};_surDeplace=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`deplace`,x:e.clientX,y:e.clientY}))};_surHaut=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`haut`,x:e.clientX,y:e.clientY}))};_surAnnule=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&this._appliquer({type:`annule`})};_surTouche=e=>{e.key===`Escape`&&this._appliquer({type:`echap`})};_surToucher=e=>{this._etat.nom===`glisse`&&e.cancelable&&e.preventDefault()};_avalerClic=e=>{let t=this._ticketClicIgnore;e.composedPath().some(e=>e instanceof HTMLElement&&e.dataset.carte!==void 0&&e.dataset.ticket===t)&&(e.stopPropagation(),e.preventDefault(),this._finIgnorerClic())};_ignorerProchainClic(e){this._finIgnorerClic(),this._ticketClicIgnore=e,window.addEventListener(`click`,this._avalerClic,{capture:!0}),this._clicIgnore=setTimeout(()=>this._finIgnorerClic(),400)}_finIgnorerClic(){window.removeEventListener(`click`,this._avalerClic,{capture:!0}),this._ticketClicIgnore=null,this._clicIgnore!==null&&(clearTimeout(this._clicIgnore),this._clicIgnore=null)}_surMenu=e=>{this._etat.nom!==`repos`&&e.preventDefault()};_ecouter(e){let t=e?`addEventListener`:`removeEventListener`;window[t](`pointermove`,this._surDeplace),window[t](`pointerup`,this._surHaut),window[t](`pointercancel`,this._surAnnule),window[t](`keydown`,this._surTouche),window[t](`contextmenu`,this._surMenu)}_appliquer(e){let{etat:t,effet:n}=Rs(this._etat,e);this._etat=t;let r=this._ticket;switch(n){case`armer_minuterie`:this._minuterie=setTimeout(()=>{this._minuterie=null,this._appliquer({type:`minuterie`})},300);break;case`demarrer`:this._demarrer();break;case`suivre`:this._suivre();break;case`clic`:this._terminer(),r&&this.options.surClic(r);break;case`deposer`:{let e=Is(this._zones,this._dernier.x,this._dernier.y,this._couloir);this._terminer(),r&&this.options.surDepot(r,e);break}case`retour`:case`abandon`:this._terminer()}}_relever(){let e=this.options.racine(),t=this._ticket;this._zones=!e||!t?[]:[...e.querySelectorAll(`[data-zone]`)].map(e=>{let n={statut:e.dataset.statut,couloir:e.dataset.couloir??``,onglet:e.hasAttribute(`data-onglet`)};return{id:e.dataset.zone??``,...n,autorisee:this.options.autorisee(t,n),rect:Bs(e.getBoundingClientRect()),cartes:[...e.querySelectorAll(`[data-carte]`)].filter(e=>e.dataset.ticket!==t).map(e=>({id:e.dataset.ticket??``,rect:Bs(e.getBoundingClientRect())}))}})}_demarrer(){let e=this._carte;if(!e||!this._ticket)return;this._relever();let t=e.getBoundingClientRect();this._decalage={x:this._dernier.x-t.left,y:this._dernier.y-t.top};try{this._pointeurId!==null&&e.setPointerCapture(this._pointeurId)}catch{}let n=e.cloneNode(!0);if(n.removeAttribute(`data-carte`),n.removeAttribute(`data-glisser`),n.removeAttribute(`tabindex`),n.removeAttribute(`id`),n.classList.add(`fantome`),n.setAttribute(`aria-hidden`,`true`),Object.assign(n.style,{position:`fixed`,left:`0px`,top:`0px`,width:`${t.width}px`,pointerEvents:`none`,zIndex:`1000`}),(this.options.racine()?.querySelector(`[data-fantome]`)??null??e.parentElement)?.appendChild(n),this._fantome=n,this._placerFantome(),typeof navigator<`u`&&typeof navigator.vibrate==`function`)try{navigator.vibrate(15)}catch{}this.options.surDebut(this._ticket,this._couloir,this._zones.filter(e=>!e.autorisee||!e.onglet&&e.couloir!==this._couloir).map(e=>e.id)),this._suivre()}_placerFantome(){if(!this._fantome)return;let e=this._dernier.x-this._decalage.x,t=this._dernier.y-this._decalage.y;this._fantome.style.transform=`translate(${e}px, ${t}px) rotate(1.5deg)`}_suivre(){this._placerFantome();let e=Is(this._zones,this._dernier.x,this._dernier.y,this._couloir);this.options.surSurvol(e?{zoneId:e.zone.id,index:e.index}:null),this._preparerDefilement()}_preparerDefilement(){let e=this.options.racine(),{x:t,y:n}=this._dernier;if(this._defilement=null,e){for(let r of e.querySelectorAll(`[data-defile]`)){let e=r.getBoundingClientRect();if(t<e.left||t>e.right||n<e.top||n>e.bottom)continue;let i=0,a=0;if(r.scrollWidth>r.clientWidth&&(t<e.left+48?i=-12:t>e.right-48&&(i=zs)),r.scrollHeight>r.clientHeight&&(n<e.top+48?a=-12:n>e.bottom-48&&(a=zs)),i||a){this._defilement={el:r,dx:i,dy:a};break}}this._defilement&&this._animation===null&&typeof requestAnimationFrame==`function`&&(this._animation=requestAnimationFrame(this._defiler))}}_defiler=()=>{this._animation=null;let e=this._defilement;e&&this._etat.nom===`glisse`&&(e.el.scrollBy(e.dx,e.dy),this._relever(),this._suivre())};_terminer(){let e=this._fantome!==null;if(this._minuterie!==null&&(clearTimeout(this._minuterie),this._minuterie=null),this._animation!==null&&typeof cancelAnimationFrame==`function`&&cancelAnimationFrame(this._animation),this._animation=null,this._defilement=null,this._ecouter(!1),this._fantome?.remove(),this._fantome=null,this._carte&&this._pointeurId!==null)try{this._carte.releasePointerCapture(this._pointeurId)}catch{}this._carte=null,this._pointeurId=null,this._zones=[],this._etat=X,e&&(this._ticket&&this._ignorerProchainClic(this._ticket),this.options.surFin()),this._ticket=null}},Hs=o`
  .panneau {
    --kf-jaune: color-mix(in srgb, #f7c234 18%, var(--kf-surface));
    --kf-jaune-bord: color-mix(in srgb, #e0b43a 45%, var(--kf-surface));
  }
  :host([data-mode-enfants]),
  .mode-enfants {
    background: color-mix(in srgb, var(--kf-primaire) 6%, var(--kf-fond));
    font-size: 16px;
  }
  /*
   * Cibles d'au moins 48 × 48 px (CA19). Les cibles plus grandes (tuiles,
   * « J'envoie », envies) sont préfixées par .panneau pour l'emporter.
   */
  .mode-enfants button,
  .mode-enfants [role="radio"],
  .mode-enfants a {
    min-height: 48px;
    min-width: 48px;
  }
  kf-vue-enfants,
  kf-carte-enfant,
  kf-tirelire,
  kf-felicitation,
  kf-qui-es-tu {
    display: block;
    min-width: 0;
  }
  kf-vue-enfants {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  /* En-tête */
  .entete-enfants h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.01em;
  }
  .etroit .entete.entete-enfants {
    flex-wrap: wrap;
  }
  /* Téléphone, en-tête habituel : l'interrupteur et « À valider » sans libellé visible. */
  .etroit .entete:not(.entete-enfants) .libelle-court {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .etroit .entete:not(.entete-enfants) {
    flex-wrap: wrap;
  }
  .etroit .entete:not(.entete-enfants) .interrupteur-enfants {
    order: 20;
    flex: none;
    padding: 0 6px;
  }
  .etroit .entete:not(.entete-enfants) .a-valider-entete {
    order: 21;
    flex: none;
    padding: 0 10px;
  }
  .etroit .entete-enfants h1 {
    flex: 1 1 160px;
    font-size: 20px;
  }
  .etroit .entete-enfants .qui {
    font-size: 15px;
  }
  .interrupteur-enfants {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 48px;
    padding: 0 14px 0 8px;
    border-radius: 99px;
    border: 2px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 700;
    overflow: hidden;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
  .icone-mode,
  .icone-a-valider {
    display: inline-flex;
    flex: none;
  }
  .retour-auto {
    font-weight: 700;
  }
  .interrupteur-enfants .glissiere {
    width: 40px;
    height: 24px;
    flex: none;
    display: flex;
    align-items: center;
    padding: 0 3px;
    border-radius: 99px;
    background: var(--kf-texte-2);
  }
  .interrupteur-enfants .glissiere span {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #ffffff;
  }
  .interrupteur-enfants[aria-checked="true"] .glissiere {
    justify-content: flex-end;
    background: #21804a;
  }
  .anneau-maintien {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 4px;
    background: #21804a;
    transform: scaleX(0);
    transform-origin: left;
  }
  .interrupteur-enfants.maintien .anneau-maintien {
    animation: kf-maintien 2s linear forwards;
  }
  @keyframes kf-maintien {
    to {
      transform: scaleX(1);
    }
  }
  .bouton.creer.idee-enfant {
    min-height: 48px;
    padding: 0 20px;
    border-radius: 99px;
    border-color: #6d3fc0;
    background: #6d3fc0;
    color: #ffffff;
    font-size: 16px;
    font-weight: 800;
    box-shadow: 0 4px 0 #4a2a86;
  }

  /* « Qui es-tu ? » habillé (plein écran) et compact */
  .qui-es-tu.habille h1 {
    font-size: 42px;
    font-weight: 800;
  }
  .qui-es-tu.habille .bouton-enfant {
    min-width: 240px;
    padding: 24px 28px;
    border-radius: 32px;
    border: 4px solid var(--kf-bordure);
    box-shadow: 0 5px 0 var(--kf-bordure);
  }
  .qui-es-tu.habille .bouton-enfant .prenom {
    font-size: 30px;
    font-weight: 800;
  }
  .qui-es-tu.habille .bouton-enfant .taches {
    font-size: 18px;
  }
  .haut-enfants {
    display: flex;
    flex-wrap: wrap;
    gap: 18px;
    align-items: stretch;
  }
  .haut-enfants > * {
    flex: 1 1 420px;
  }
  .qui-compact {
    display: flex;
    flex-direction: column;
    gap: 12px;
    height: 100%;
    padding: 16px 20px;
    border-radius: 26px;
    border: 2px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .qui-compact h2,
  .a-prendre-enfants h2 {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
  }
  .rangee-qui {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
  }
  .enfant-compact {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 10px 18px;
    border-radius: 26px;
    border: 4px solid transparent;
    background: var(--kf-surface);
  }
  .enfant-compact[aria-checked="true"] {
    border-color: var(--kf-texte);
    background: var(--kf-jaune);
    box-shadow: 0 5px 0 var(--kf-texte);
  }
  .enfant-compact .prenom {
    font-size: 20px;
    font-weight: 800;
  }
  .aide-qui {
    flex: 1 1 180px;
    color: var(--kf-texte-2);
    font-size: 15px;
    font-weight: 700;
    line-height: 1.4;
  }

  /* Tirelire */
  .tirelire {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 14px 18px;
    height: 100%;
    padding: 16px 20px;
    border-radius: 26px;
    border: 2px solid var(--kf-jaune-bord);
    background: var(--kf-jaune);
  }
  .cadre-cochon {
    width: 76px;
    height: 76px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 22px;
    background: var(--kf-surface);
    color: #c2557a;
  }
  .cochon .corps {
    fill: #ffd3e0;
  }
  .tirelire-chiffres {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .tirelire-de {
    font-size: 19px;
    font-weight: 700;
  }
  .tirelire-total {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 46px;
    font-weight: 800;
    line-height: 1;
  }
  .tirelire-semaine,
  .tirelire-reserve {
    font-size: 15px;
    font-weight: 800;
  }
  .tirelire-envie {
    margin-left: auto;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .panneau .bouton-envie {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-height: 72px;
    padding: 10px 18px;
    border: 0;
    border-radius: 22px;
    background: #c2410c;
    color: #ffffff;
    font-size: 17px;
    font-weight: 800;
    box-shadow: 0 5px 0 #8a2e08;
  }
  .bouton-envie.manque {
    background: #efe8d2;
    color: #6e5f33;
    box-shadow: 0 5px 0 #d9cfae;
  }
  .libelle-envie {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .rangee-etoiles {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 3px;
  }
  .gratuit {
    font-size: 13px;
    font-weight: 800;
    text-align: center;
  }
  .etoile-svg.pleine path {
    fill: #f7c234;
    stroke: #b07a00;
  }
  .etoile-svg.manquante path {
    fill: #d6d0c0;
    stroke: #b3aa92;
  }
  .bouton-envie:not(.manque) .etoile-svg.pleine path {
    stroke: #ffffff;
  }

  /* « Qui veut s'en occuper ? » */
  .a-prendre-enfants {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px;
    border-radius: 28px;
    border: 2px solid var(--kf-jaune-bord);
    background: var(--kf-jaune);
  }
  .tete-a-prendre {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 12px;
  }
  .aide-a-prendre {
    font-size: 15px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .tout-est-pris {
    font-size: 16px;
    font-weight: 800;
  }
  .grille-a-prendre {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 14px;
  }
  .etroit .grille-a-prendre {
    grid-template-columns: 1fr;
  }

  /* Carte enfant */
  .carte-enfant {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border-radius: 18px;
    border: 2px solid transparent;
    background: var(--kf-surface);
    box-shadow: 0 3px 0 rgba(27, 36, 51, 0.1);
    cursor: pointer;
  }
  .carte-enfant.idee {
    border: 2px dashed #a98ae0;
  }
  .carte-enfant.faite {
    border-color: color-mix(in srgb, #21804a 35%, var(--kf-surface));
    background: color-mix(in srgb, #21804a 8%, var(--kf-surface));
    box-shadow: 0 3px 0 color-mix(in srgb, #21804a 35%, var(--kf-surface));
  }
  .carte-enfant.a-prendre {
    gap: 14px;
    padding: 16px;
    border-radius: 22px;
    border-color: var(--kf-jaune-bord);
    box-shadow: 0 4px 0 var(--kf-jaune-bord);
  }
  .carte-enfant.envoi {
    opacity: 0.7;
  }
  .tete-carte-enfant {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .a-prendre .tete-carte-enfant {
    gap: 14px;
  }
  .picto-enfant-cadre {
    position: relative;
    flex: none;
    display: flex;
  }
  .picto-enfant {
    width: 52px;
    height: 52px;
    display: grid;
    place-items: center;
    border-radius: 15px;
    font-size: 32px;
    line-height: 1;
    --mdc-icon-size: 32px;
  }
  .a-prendre .picto-enfant {
    width: 64px;
    height: 64px;
    border-radius: 18px;
    font-size: 40px;
    --mdc-icon-size: 40px;
  }
  .coin-etoile {
    position: absolute;
    top: -9px;
    right: -9px;
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 2px solid #f1d36b;
    background: #ffffff;
    box-shadow: 0 2px 0 rgba(27, 36, 51, 0.12);
  }
  .a-prendre .coin-etoile {
    top: -10px;
    right: -10px;
    width: 36px;
    height: 36px;
  }
  .corps-carte-enfant {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .titre-enfant {
    font-size: 16px;
    font-weight: 800;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .a-prendre .titre-enfant {
    font-size: 18px;
  }
  .reperes-enfant {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .puce-enfant {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    border-radius: 99px;
    background: #eef3f8;
    color: #33475e;
    font-size: 13px;
    font-weight: 800;
  }
  .puce-enfant.retard {
    background: #ffe6cc;
    color: #8a3d00;
  }
  .puce-enfant.plus-etoile,
  .puce-enfant.prix-envie {
    background: #fff3c4;
    color: #5c4400;
  }
  .puce-enfant.epingle {
    background: #e3edf9;
    color: #24476e;
  }
  .puce-enfant.demandee {
    background: #ede4fb;
    color: #5b34a3;
  }
  .action-enfant {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    padding: 0 12px;
    border: 0;
    border-radius: 14px;
    color: #ffffff;
    font-size: 16px;
    font-weight: 800;
  }
  .action-enfant.commencer {
    background: #9a5b00;
    box-shadow: 0 3px 0 #6e4100;
  }
  .action-enfant.finir {
    background: #1f7a45;
    box-shadow: 0 3px 0 #145230;
  }
  .action-enfant.reprendre {
    background: #5b6b7d;
    box-shadow: 0 3px 0 #3d4955;
  }
  .action-enfant.bloquee {
    background: #e4e8ed;
    color: #4b5866;
    box-shadow: 0 3px 0 #c9d0d8;
    cursor: default;
  }
  .pas-moi {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    border-radius: 14px;
    border: 2px solid #c9b46a;
    background: #fffaf0;
    color: #6b5310;
    font-size: 15px;
    font-weight: 800;
  }
  .preneurs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
  .c-est-moi {
    font-size: 14px;
    font-weight: 800;
    color: var(--kf-texte-2);
  }
  .preneur {
    width: 60px;
    height: 60px;
    display: grid;
    place-items: center;
    padding: 0;
    border-radius: 50%;
    border: 0;
    background: transparent;
  }
  /* Limite d'en-cours atteinte : grisé, mais touchable pour le retour doux. */
  .preneur.bloque {
    opacity: 0.45;
    filter: grayscale(1);
  }

  /* Couloirs */
  .tableau-enfants {
    min-width: 1100px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ligne-colonnes-enfants {
    display: grid;
    gap: 12px;
    padding: 0 14px;
  }
  .colonne-enfant {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 4px 2px;
    font-size: 18px;
    font-weight: 800;
  }
  .colonne-enfant .nombre {
    margin-left: auto;
    font-size: 15px;
    color: var(--kf-texte-2);
  }
  .icone-colonne {
    width: 34px;
    height: 34px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 12px;
    color: #ffffff;
  }
  .colonne-enfant.repliee {
    justify-content: center;
    padding: 0;
  }
  .deplier-pause {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    width: 56px;
    padding: 4px 0;
    border: 0;
    border-radius: 14px;
    background: transparent;
  }
  .replier-pause {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0;
    border: 0;
    background: transparent;
    font: inherit;
    color: inherit;
  }
  .deplier-pause .nombre {
    margin: 0;
    font-weight: 800;
  }
  .couloir-enfant {
    display: grid;
    gap: 12px;
    padding: 14px;
    border-radius: 26px;
    border: 3px solid transparent;
    align-items: start;
  }
  .tete-couloir-enfant {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 2px;
  }
  .qui-couloir {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  .prenom-couloir {
    font-size: 22px;
    font-weight: 800;
  }
  .jauge {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .case-jauge {
    width: 22px;
    height: 12px;
    border-radius: 99px;
    border: 2px solid;
  }
  .jauge-texte {
    margin-left: 4px;
    padding: 1px 9px;
    border-radius: 99px;
    background: var(--kf-surface);
    font-size: 16px;
    font-weight: 700;
  }
  .pastille-etoiles {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 48px;
    padding: 0 14px 0 10px;
    border-radius: 99px;
    border: 2px solid #f1d36b;
    background: #fff3c4;
    color: #5c4400;
    font-size: 22px;
    font-weight: 800;
  }
  .cellule-enfant {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 60px;
  }
  .cellule-enfant.repliee {
    align-self: stretch;
    border-radius: 14px;
    background: color-mix(in srgb, #c0375b 8%, transparent);
  }

  /* Téléphone : un couloir à la fois */
  .couloir-enfant.etroit {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 12px;
    border-radius: 22px;
  }
  .colonne-etroite {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .etroit .haut-enfants > * {
    flex-basis: 100%;
  }
  .etroit .tete-couloir-enfant {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
  }

  /* Félicitation : étoiles qui grossissent et s'effacent (transform, opacité). */
  .felicitation {
    position: relative;
    display: inline-flex;
    align-self: flex-start;
    padding: 6px 12px;
    border-radius: 14px;
    background: #1f7a45;
    color: #ffffff;
    font-size: 15px;
    font-weight: 800;
  }
  .etincelles span {
    position: absolute;
    top: -14px;
    color: #f7c234;
    font-size: 18px;
    opacity: 0;
    animation: kf-etincelle 1.2s ease-out forwards;
  }
  .etincelles span:nth-child(1) {
    left: 4px;
  }
  .etincelles span:nth-child(2) {
    left: 45%;
    animation-delay: 0.15s;
  }
  .etincelles span:nth-child(3) {
    right: 4px;
    animation-delay: 0.3s;
  }
  @keyframes kf-etincelle {
    0% {
      opacity: 1;
      transform: translateY(0) scale(0.4);
    }
    100% {
      opacity: 0;
      transform: translateY(-16px) scale(1.4);
    }
  }

  /* Message doux (limite d'en-cours en mode enfants) */
  .notification.douce {
    align-items: center;
    border: 2px solid #f1dc8c;
    border-left-width: 2px;
    background: #fff7d6;
    color: #5c4400;
    font-size: 17px;
    font-weight: 800;
  }
  .jauge-douce {
    display: inline-flex;
    gap: 3px;
  }
  .jauge-douce span {
    width: 16px;
    height: 10px;
    border-radius: 99px;
    background: #b07a00;
  }

  /* « J'ai une idée » (maquette IdeeEnfant) */
  kf-idee-enfant,
  kf-mes-etoiles,
  kf-idees-a-valider,
  kf-ligne-a-valider,
  kf-param-etoiles {
    display: block;
    min-width: 0;
  }
  .idee-enfant,
  .mes-etoiles,
  .idees-a-valider {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 18px 20px 24px;
    border-radius: 28px;
    background: var(--kf-surface);
    border: 2px solid var(--kf-bordure);
  }
  .etroit .idee-enfant,
  .etroit .mes-etoiles,
  .etroit .idees-a-valider {
    padding: 12px;
    border-radius: 20px;
  }
  .tete-idee {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
  }
  .tete-idee h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
  }
  .etroit .tete-idee h1 {
    font-size: 22px;
  }
  .idee-enfant h2,
  .mes-etoiles h2 {
    margin: 0;
    font-size: 26px;
    font-weight: 800;
  }
  .etapes-idee {
    display: inline-flex;
    gap: 8px;
  }
  .point-etape {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--kf-surface-2);
    border: 2px solid var(--kf-bordure);
  }
  .point-etape.fait {
    background: #6d3fc0;
    border-color: #6d3fc0;
  }
  .tuiles-idee {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
  }
  .etroit .tuiles-idee {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .panneau .tuile-idee {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 236px;
    border-radius: 28px;
    border: 3px solid color-mix(in srgb, #6d3fc0 30%, var(--kf-surface));
    background: color-mix(in srgb, #6d3fc0 8%, var(--kf-surface));
    box-shadow: 0 5px 0 color-mix(in srgb, #6d3fc0 30%, var(--kf-surface));
  }
  .etroit .tuile-idee {
    min-height: 130px;
  }
  .picto-tuile {
    font-size: 72px;
    line-height: 1;
  }
  .etroit .picto-tuile {
    font-size: 48px;
  }
  .mot-tuile {
    font-size: 24px;
    font-weight: 800;
  }
  .raconter-idee {
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-width: 760px;
  }
  .champ-idee {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 18px;
    font-weight: 700;
  }
  .champ-idee .champ {
    min-height: 56px;
    font-size: 20px;
  }
  .apercu-idee {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 14px 18px;
    border-radius: 22px;
    border: 3px dashed;
    background: var(--kf-surface);
  }
  .apercu-idee .picto-tuile {
    font-size: 52px;
  }
  .apercu-idee .titre-enfant {
    flex: 1;
    font-size: 22px;
  }
  .aide-idee {
    font-size: 16px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .panneau .envoyer-idee {
    min-height: 96px;
    border: 0;
    border-radius: 28px;
    background: #1f7a45;
    color: #ffffff;
    font-size: 28px;
    font-weight: 800;
    box-shadow: 0 6px 0 #145230;
  }
  .manque-envie {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .retour-idee {
    align-self: flex-start;
  }
  .idee-partie {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 24px 12px;
    text-align: center;
  }
  .idee-partie .picto-tuile {
    font-size: 96px;
  }
  .idee-partie p {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
  }
  .boutons-idee {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 14px;
  }
  .boutons-idee .bouton {
    min-height: 56px;
    padding: 0 24px;
    border-radius: 99px;
    font-size: 18px;
    font-weight: 800;
  }

  /* « Mes étoiles » (maquette EtoilesA) */
  .tirelire.grande {
    height: auto;
  }
  .grille-etoiles {
    flex: 1 1 280px;
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .case-etoile.reservee svg {
    opacity: 0.45;
  }
  .comment-gagner,
  .envies {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .comment-gagner h2,
  .envies h2 {
    font-size: 22px;
  }
  .regle-etoile {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 17px;
    font-weight: 700;
  }
  .liste-envies {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 12px;
  }
  .etroit .liste-envies {
    grid-template-columns: 1fr;
  }
  .envie-suggeree {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    padding: 14px;
    border-radius: 20px;
    border: 2px solid var(--kf-jaune-bord, #f1dc8c);
    background: var(--kf-surface);
  }
  .envie-suggeree .picto-enfant {
    background: color-mix(in srgb, #f7c234 18%, var(--kf-surface));
  }
  .action-envie {
    flex: 1 1 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .encore {
    font-size: 15px;
    font-weight: 800;
  }
  .panneau .je-la-veux {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 58px;
    padding: 0 22px;
    border: 0;
    border-radius: 20px;
    background: #c2410c;
    color: #ffffff;
    font-size: 18px;
    font-weight: 800;
    box-shadow: 0 5px 0 #8a2e08;
  }
  .panneau .autre-envie {
    align-self: flex-start;
    min-height: 56px;
    font-size: 17px;
    font-weight: 800;
  }

  /* « Idées à valider » (maquette Mobile) */
  .liste-a-valider {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .ligne-valider-enfant {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
    padding: 12px;
    border-radius: var(--kf-rayon);
    border: 1px dashed #a98ae0;
    background: var(--kf-surface);
  }
  .ligne-valider-enfant.envie {
    border-style: solid;
    border-color: #f1d36b;
    background: color-mix(in srgb, #f7c234 8%, var(--kf-surface));
  }
  .qui-valider {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .picto-valider {
    font-size: 34px;
    line-height: 1;
    --mdc-icon-size: 34px;
  }
  .corps-valider {
    flex: 1 1 180px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .corps-valider .genre {
    font-size: 13px;
    font-weight: 700;
    color: #5b34a3;
  }
  .corps-valider .genre-envie {
    color: #7a5600;
  }
  .titre-valider {
    font-size: 16px;
    font-weight: 700;
  }
  .ligne-valider-enfant .actions-valider {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .etroit .ligne-valider-enfant .actions-valider {
    flex: 1 1 100%;
  }
  .choix-envie {
    display: inline-flex;
    flex-direction: column;
    gap: 2px;
    max-width: 200px;
  }
  .nature-valider button {
    min-width: 44px;
  }
  .a-valider-entete {
    font-weight: 700;
  }
  .nombre-a-valider {
    min-width: 22px;
    padding: 1px 7px;
    border-radius: 99px;
    background: #6d3fc0;
    color: #ffffff;
    font-size: 13px;
    font-weight: 800;
  }

  /* Paramètres : prix d'une envie et tirelires (carte placée après les options) */
  kf-param-etoiles {
    order: 5;
  }
  .prix-envie-param {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    margin-top: 8px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid #f1dc8c;
    background: color-mix(in srgb, #f7c234 16%, var(--kf-surface));
  }
  .stepper-prix {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .valeur-prix {
    min-width: 84px;
    text-align: center;
    font-size: 16px;
    font-weight: 800;
  }
  .chiffres-tirelire {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
    flex: 1;
  }
  .dispo-tirelire {
    font-size: 16px;
  }
  .correction-etoiles {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border-radius: 12px;
    background: var(--kf-surface-2);
  }
  .ligne-correction {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .montant-correction {
    width: 90px;
  }
  .apercu-correction {
    font-size: 18px;
    font-weight: 800;
  }
  .journal-etoiles {
    margin: 0;
    padding: 0 0 0 4px;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .journal-etoiles li {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
    padding: 6px 0;
    border-bottom: 1px solid var(--kf-bordure);
  }
  .date-journal {
    min-width: 64px;
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .texte-journal {
    font-weight: 700;
  }
  .tirelires-archives summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
    font-weight: 700;
  }

  /* P3-c : un enfant à la fois (maquette Tablette, carte murale) */
  kf-vue-un-enfant {
    display: block;
    min-width: 0;
  }
  .un-enfant {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .tete-un-enfant {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
  }
  .prenom-un-enfant {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
  }
  .tete-un-enfant .pastille-etoiles {
    align-self: center;
  }
  /* « Mes tâches » à gauche, « Qui veut s'en occuper ? » à droite (38 %,
     300 px au moins) ; sous 700 px de large, l'un sous l'autre (E1). */
  .blocs-un-enfant {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(300px, 38%);
    gap: 16px;
    align-items: start;
  }
  .blocs-un-enfant.empile {
    grid-template-columns: minmax(0, 1fr);
  }
  .mes-taches-un-enfant {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    padding: 14px;
    border-radius: 26px;
  }
  .tete-mes-taches {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
  .tete-mes-taches h3,
  .a-prendre-un-enfant h3 {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
  }
  .lignes-un-enfant,
  .liste-a-prendre-un-enfant {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .rien-a-faire-un-enfant {
    padding: 18px;
    border-radius: 20px;
    background: color-mix(in srgb, var(--kf-surface) 70%, transparent);
    font-size: 18px;
    font-weight: 800;
  }
  .carte-enfant.ligne-enfant {
    flex-direction: row;
    align-items: center;
    gap: 14px;
    padding: 12px 12px 12px 14px;
    border-radius: 22px;
    border-color: var(--kf-surface);
  }
  .carte-enfant.ligne-enfant[data-statut="en_cours"] {
    border-color: color-mix(in srgb, #f0c77a 80%, var(--kf-surface));
  }
  .ligne-enfant .picto-enfant {
    width: 68px;
    height: 68px;
    border-radius: 18px;
    font-size: 42px;
    --mdc-icon-size: 42px;
  }
  .ligne-enfant .titre-enfant {
    font-size: 19px;
  }
  .ligne-enfant .reperes-enfant .puce-enfant {
    font-size: 14px;
  }
  .puce-enfant.etat-ligne.en_cours {
    background: #fbecd2;
    color: #7a4800;
  }
  .puce-enfant.etat-ligne.retard {
    background: #ffe6cc;
    color: #8a3d00;
  }
  .ligne-enfant .action-enfant {
    flex: none;
    min-width: 170px;
    min-height: 60px;
    padding: 0 16px;
    border-radius: 18px;
    font-size: 18px;
  }
  .ligne-enfant .pas-moi {
    flex: none;
    min-height: 60px;
    padding: 0 14px;
    border-radius: 18px;
  }
  .etroit .ligne-enfant,
  .empile .ligne-enfant {
    flex-wrap: wrap;
  }
  .pied-mes-taches {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    border-radius: 18px;
    background: color-mix(in srgb, var(--kf-surface) 70%, transparent);
  }
  .titre-fini {
    font-size: 15px;
    font-weight: 800;
    color: var(--kf-succes);
  }
  .fini-un-enfant {
    position: relative;
    flex: none;
    display: flex;
  }
  .picto-fini {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border-radius: 12px;
    background: color-mix(in srgb, #21804a 18%, var(--kf-surface));
    font-size: 26px;
    line-height: 1;
    --mdc-icon-size: 26px;
  }
  .fini-un-enfant .coin-etoile {
    top: -7px;
    right: -7px;
    width: 24px;
    height: 24px;
  }
  .idees-attente {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 99px;
    border: 2px dashed #a98ae0;
    background: var(--kf-surface);
    color: #5b34a3;
    font-size: 15px;
    font-weight: 800;
  }
  .a-prendre-un-enfant {
    min-width: 0;
    padding: 14px;
    border-radius: 26px;
  }
  .preneur.unique {
    width: auto;
    height: auto;
    min-height: 56px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 0 18px 0 8px;
    border-radius: 16px;
    border: 3px solid var(--kf-primaire);
    background: var(--kf-surface);
    font-size: 18px;
    font-weight: 800;
  }
  .aide-un-enfant {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }

  @media (prefers-reduced-motion: reduce) {
    .mode-enfants *,
    .mode-enfants *::before,
    .mode-enfants *::after {
      animation: none !important;
      transition: none !important;
    }
    .interrupteur-enfants.maintien .anneau-maintien {
      transform: scaleX(1);
      opacity: 0.6;
    }
  }
`,Us=o`
  :host {
    --kf-modele-bleu: var(--primary-color, #1f62c4);
    --kf-modele-voile: rgba(15, 23, 42, 0.38);
    --kf-modele-filet: #eef1f5;
    --kf-modele-message: #17212c;
    --kf-modele-action: #93c5fd;
    --kf-modele-encadre: #f5f8fd;
    --kf-modele-encadre-bord: #c7d7f2;
    --kf-modele-segments: #e3e8ee;
    --kf-modele-clair: #eef4fd;
    --kf-modele-cree: #f5f9ff;
    --kf-modele-cree-bord: #9ec0ef;
    --kf-modele-danger: #a8203f;
    --kf-modele-danger-bord: #f0c4cf;
    --kf-modele-bouton-bas: 52px;
    --kf-modele-ligne: 56px;
  }

  /* Titres qui reçoivent le focus à l'ouverture : pas d'anneau (ce ne sont pas des commandes). */
  .titre-feuille:focus,
  .titre-choisir:focus,
  .page-modeles h1:focus,
  #kf-fiche-modele-titre:focus {
    outline: none;
  }

  /* Boutons « Modèles » (en-tête) et paire du bas (téléphone) */
  .bouton-modeles-entete,
  .bouton-modeles {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1.5px solid var(--kf-modele-bleu);
    background: var(--kf-surface);
    color: var(--kf-modele-bleu);
    font-weight: 700;
  }
  .boutons-bas {
    position: fixed;
    right: 16px;
    bottom: max(20px, env(safe-area-inset-bottom));
    z-index: 800;
    display: flex;
    gap: 10px;
  }
  /* La dernière carte peut remonter au-dessus des boutons du bas. */
  .etroit .liste-mobile {
    padding-bottom: 160px;
  }
  .boutons-bas button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: var(--kf-modele-bouton-bas);
    padding: 0 18px;
    border-radius: 16px;
    font-size: 16px;
    font-weight: 700;
    box-shadow: 0 6px 18px rgba(20, 32, 48, 0.22);
  }
  .boutons-bas .bouton-nouveau {
    border: 0;
    background: var(--kf-modele-bleu);
    color: var(--kf-sur-primaire);
  }

  /* Feuille « Ajouter depuis un modèle » */
  .voile-modeles {
    position: fixed;
    inset: 0;
    z-index: 950;
    background: var(--kf-modele-voile);
  }
  .voile-modeles.transparent {
    background: transparent;
  }
  .feuille-modeles {
    position: fixed;
    z-index: 960;
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: calc(100dvh - 48px);
    overflow-y: auto;
    padding: 12px 16px 20px;
    background: var(--kf-surface);
    color: var(--kf-texte);
    box-shadow: 0 -8px 30px rgba(20, 32, 48, 0.25);
  }
  .feuille-bas {
    left: 0;
    right: 0;
    bottom: 0;
    border-radius: 20px 20px 0 0;
    padding-bottom: max(20px, env(safe-area-inset-bottom));
  }
  .dialogue-modeles {
    top: 64px;
    right: 24px;
    width: min(440px, calc(100vw - 32px));
    border-radius: 16px;
    box-shadow: 0 12px 40px rgba(20, 32, 48, 0.25);
  }
  .poignee-feuille {
    align-self: center;
    width: 40px;
    height: 5px;
    border-radius: 3px;
    background: #cfd6de;
  }
  .tete-feuille {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .titre-feuille {
    flex: 1;
    margin: 0;
    font-size: 20px;
  }
  .gerer-modeles {
    min-height: 44px;
    font-weight: 600;
  }
  .fermer-invisible {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
    padding: 0;
  }
  .consigne-modeles {
    margin: 0;
    color: var(--kf-texte-2);
    font-size: 14px;
  }
  .liste-modeles {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .ligne-modele {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 0;
    border-top: 1px solid var(--kf-modele-filet);
  }
  .ligne-modele:first-child {
    border-top: 0;
  }
  .ligne-modele.grisee {
    opacity: 0.55;
  }
  .appliquer-modele,
  .choisir-param-modele {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: var(--kf-modele-ligne);
    padding: 6px 4px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    text-align: left;
    cursor: pointer;
  }
  .vignette-modele {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 12px;
    font-size: 22px;
  }
  .textes-modele {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .nom-modele {
    font-size: 16px;
    font-weight: 700;
  }
  .resume-modele {
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .avertissement-modele {
    font-size: 13px;
    color: var(--kf-alerte);
  }
  .choisir-modele {
    flex: none;
    min-height: 44px;
    padding: 0 14px;
    border: 1.5px solid var(--kf-bordure);
    border-radius: 12px;
    background: var(--kf-surface);
    font-weight: 600;
  }
  .feuille-vide {
    padding: 12px 0;
    color: var(--kf-texte-2);
  }

  /* « Choisir… » */
  .encadre-choisir {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px;
    border: 1px solid var(--kf-modele-encadre-bord);
    border-radius: 14px;
    background: var(--kf-modele-encadre);
  }
  .titre-choisir {
    margin: 0;
    font-size: 17px;
  }
  .intitule-choisir {
    font-size: 13px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .pour-groupe {
    margin: 0;
  }
  .puces-membres {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .puce-membre {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 4px 14px 4px 6px;
    border: 2px solid #d7dde5;
    border-radius: 999px;
    background: var(--kf-surface);
    font-weight: 600;
  }
  .puce-membre[aria-pressed="true"] {
    border-color: var(--couleur-membre, var(--kf-modele-bleu));
  }
  .segments {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--kf-modele-segments);
  }
  .segments .segment {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 6px;
    color: var(--kf-texte);
    min-height: 44px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    font-weight: 600;
  }
  .segments .segment[aria-checked="true"] {
    background: var(--kf-surface);
    font-weight: 700;
    box-shadow: 0 1px 3px rgba(20, 32, 48, 0.15);
  }
  .actions-choisir {
    display: flex;
    gap: 10px;
  }
  .actions-choisir .retour-choisir {
    flex: 1;
    min-height: 48px;
  }
  .actions-choisir .creer-choisi {
    flex: 2;
    min-height: 48px;
  }
  .actions-choisir .creer-choisi[aria-disabled="true"] {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Message d'information et « Annuler » */
  .notifications-info {
    position: fixed;
    left: 50%;
    bottom: 24px;
    z-index: 900;
    transform: translateX(-50%);
    width: min(520px, calc(100vw - 32px));
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .etroit .notifications-info {
    left: 16px;
    right: 16px;
    bottom: 92px;
    width: auto;
    transform: none;
  }
  .notification.info {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px 12px 16px;
    border: 0;
    border-radius: 14px;
    background: var(--kf-modele-message);
    color: #ffffff;
    font-size: 14px;
    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.35);
  }
  .notification.info .bouton-icone {
    flex: none;
    border-color: rgba(255, 255, 255, 0.35);
    background: transparent;
    color: #ffffff;
  }
  .action-notification {
    flex: none;
    min-height: 44px;
    padding: 0 10px;
    border: 0;
    background: transparent;
    color: var(--kf-modele-action);
    font-weight: 700;
  }

  /* Cartes créées à l'instant */
  .carte.depuis-modele {
    background: var(--kf-modele-cree);
    border-color: var(--kf-modele-cree-bord);
  }
  .pastille-modele {
    margin-left: 6px;
    padding: 1px 8px;
    border-radius: 999px;
    background: #dbe8fb;
    color: var(--kf-modele-bleu);
    font-size: 11px;
    font-weight: 700;
  }

  /* Paramètres › Modèles de tâches */
  .ligne-nav-modeles {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 56px;
    text-align: left;
    cursor: pointer;
  }
  .ligne-nav-modeles .titre-nav {
    flex: 1;
    font-size: 16px;
    font-weight: 700;
  }
  .ligne-nav-modeles .chevron {
    font-size: 22px;
    color: var(--kf-texte-2);
  }
  .page-modeles {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 760px;
  }
  .fil-param {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--kf-texte-2);
  }
  .page-modeles h1 {
    margin: 0;
    font-size: 28px;
  }
  .intro-modeles {
    margin: 0;
    color: var(--kf-texte-2);
  }
  .liste-modeles-param {
    border-radius: 16px;
  }
  .liste-param-modeles,
  .liste-archives-modeles {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .ligne-param-modele {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 0;
    border-top: 1px solid var(--kf-modele-filet);
  }
  .ligne-param-modele:first-child {
    border-top: 0;
  }
  .ligne-param-modele.courante .choisir-param-modele {
    box-shadow: inset 0 0 0 2px var(--kf-modele-bleu);
    background: var(--kf-modele-encadre);
  }
  .ligne-param-modele.glissee {
    opacity: 0.6;
  }
  .ligne-param-modele.archivee {
    opacity: 0.6;
  }
  .choisir-param-modele {
    min-height: 52px;
  }
  .poignee-modele {
    flex: none;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--kf-texte-2);
    cursor: grab;
    touch-action: none;
  }
  .nouveau-modele {
    width: 100%;
    min-height: 48px;
    margin-top: 8px;
    border: 1.5px dashed var(--kf-bordure);
    border-radius: 12px;
    background: transparent;
    color: var(--kf-modele-bleu);
    font-weight: 700;
  }
  .archives-modeles summary {
    min-height: 44px;
    padding: 10px 0;
    cursor: pointer;
    color: var(--kf-texte-2);
  }

  /* Fiche du modèle */
  .fiche-modele-form {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .fiche-modele-form h2 {
    margin: 0;
  }
  .ligne-titre-modele {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .segments-modele button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 52px;
  }
  .aide-segment {
    font-size: 12px;
    font-weight: 400;
    color: var(--kf-texte-2);
  }
  .grille-modele {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .sous-champ {
    margin-top: 6px;
  }
  .etiquettes-modele {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .retirer-etiquette {
    min-width: 28px;
    min-height: 28px;
    border: 0;
    background: transparent;
  }
  .encadre-clair,
  .encadre-ha {
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--kf-modele-clair);
  }
  .encadre-ha {
    background: var(--kf-surface-2);
  }
  .encadre-clair p,
  .encadre-ha p {
    margin: 4px 0 0;
  }
  .entite-bouton {
    font-size: 13px;
    overflow-wrap: anywhere;
  }
  .actions-modele {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    padding-top: 12px;
    border-top: 1px solid var(--kf-bordure);
  }
  .actions-modele .espace {
    flex: 1;
  }
  .supprimer-modele {
    color: var(--kf-modele-danger);
    border-color: var(--kf-modele-danger-bord);
  }
  .dialogue-fiche-modele {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    margin: 0;
    border: 0;
    color: var(--kf-texte);
    width: min(680px, calc(100vw - 24px));
    max-height: calc(100dvh - 24px);
    overflow-y: auto;
    padding: 20px;
    border-radius: 16px;
    background: var(--kf-surface);
    box-shadow: 0 12px 40px rgba(20, 32, 48, 0.3);
  }
  @media (max-width: 600px) {
    .grille-modele {
      grid-template-columns: 1fr;
    }
  }
  .dialogue-fiche-modele::backdrop {
    background: var(--kf-modele-voile);
  }
`,Ws=1,Gs=700;function Ks(e){try{return new URL(e).searchParams.get(`v`)}catch{return null}}var qs=Ks(import.meta.url),Js=[`pointerdown`,`keydown`,`wheel`,`touchstart`],Ys=class extends He{static styles=[$t,Hs,Us];static properties={_etat:{state:!0},_etatClient:{state:!0},_vue:{state:!0},_bandeau:{state:!0},_notifications:{state:!0},_apercu:{state:!0},_attente:{state:!0},_confirmation:{state:!0},_enfant:{state:!0},_maintenant:{state:!0},_onglet:{state:!0},_glisse:{state:!0},_largeurEtroite:{state:!0},_felicitations:{state:!0},_ecranEnfant:{state:!0}};_numeroFelicitation=0;_minuteriesFelicitations=/* @__PURE__ */ new Map;versionModule=qs;horloge=We;_hass;_connexion=null;_client=null;_intervalle=null;_observateurTaille=null;_numeroNotification=0;_minuteriesNotifications=/* @__PURE__ */ new Map;_ecranPartage;_deplacements;_glisser;constructor(){if(super(),Object.prototype.hasOwnProperty.call(this,`hass`)){let e=this.hass;delete this.hass,this._hass=e}this._etat=null,this._etatClient=`arrete`,this._vue=null,this._bandeau=null,this._notifications=[],this._apercu=null,this._attente=null,this._confirmation=null,this._enfant=null,this._maintenant=/* @__PURE__ */ new Date,this._onglet=`en_cours`,this._glisse=null,this._largeurEtroite=!1,this._felicitations=/* @__PURE__ */ new Map,this._ecranEnfant=null,this._ecranPartage=new Ms(()=>this._retourSelecteur(),{setTimeout:(e,t)=>this.horloge.setTimeout(e,t),clearTimeout:e=>this.horloge.clearTimeout(e)},this.delaiEcranPartage()),this._deplacements=new ks(e=>this._exigerClient().deplacer(e.ticket,e.statut,e.ordre,e.attente),(e,t)=>this._notifierRefus(e,t),()=>this.requestUpdate()),this._glisser=new Vs(this,{racine:()=>this.renderRoot,autorisee:(e,t)=>this._zoneAutorisee(e,t),surDebut:(e,t,n)=>{this._glisse={ticketId:e,couloir:t,zonesInterdites:new Set(n),cible:null}},surSurvol:e=>{let t=this._glisse;!t||t.cible?.zoneId===e?.zoneId&&t.cible?.index===e?.index||(this._glisse={...t,cible:e})},surDepot:(e,t)=>this._deposer(e,t),surFin:()=>{this._glisse=null},surClic:e=>this._ouvrirTicket(e)})}vueInitiale(e){return Nr(e.moi,e)}ecritureAutorisee(){return!0}versionAttendue(){}delaiEcranPartage(){return js}surClientDemarre(e){}avantArretClient(){}_ouvrirTicket(e){let t=this._etat;t&&t.tickets.has(e)&&(this._apercu=e)}_ouvrirCreation(e){}projetsProposes(){return null}statutsAffiches(){return H}ticketsDesProjets(e,t){return t}avecAValider(){return!0}lienEdition(e,t){return null}surLienEdition(e){}get hass(){return this._hass}set hass(e){this._hass=e,(e?.connection??null)!==this._connexion&&this.isConnected&&this._demarrerClient()}connectedCallback(){super.connectedCallback(),this._demarrerClient(),this._demarrerRafraichissement();for(let e of Js)this.addEventListener(e,this._surActivite,{passive:!0,capture:!0});typeof ResizeObserver<`u`&&(this._observateurTaille=new ResizeObserver(e=>{let t=e[0]?.contentRect.width??0;t>0&&(this._largeurEtroite=t<700)}),this._observateurTaille.observe(this))}disconnectedCallback(){super.disconnectedCallback(),this._arreterClient(),this._ecranPartage.oublier(),this._ecranPartage.arreter(),this._fermerNotifications(),this._fermerFelicitations(),this._arreterRafraichissement();for(let e of Js)this.removeEventListener(e,this._surActivite,{capture:!0});this._observateurTaille?.disconnect(),this._observateurTaille=null}_demarrerRafraichissement(){this._intervalle===null&&(this._intervalle=setInterval(()=>{this._maintenant=/* @__PURE__ */ new Date},Ze))}_arreterRafraichissement(){this._intervalle!==null&&clearInterval(this._intervalle),this._intervalle=null}_surActivite=()=>{this.surActivite()};surActivite(){this._ecranPartage.activite()}_exigerClient(){if(!this._client)throw{code:3,message:w.erreurs.connexionPerdue};return this._client}_arreterClient(){this.avantArretClient(),this._client?.arreter(),this._client=null,this._connexion=null}_demarrerClient(){let e=this._hass?.connection??null;if(e===this._connexion&&this._client||(this._arreterClient(),!e))return;this._connexion=e;let t={surEtat:e=>this._surEtatClient(e),surInstantane:e=>this._surInstantane(e),surChangements:e=>this._surChangements(e),surMoi:e=>this._surMoi(e),surTicket:e=>this._majEtat(wn(this._exigerEtat(),e))};this._client=new as(e,t,this.horloge),this._client.auNomDe=this._enfant,this._client.demarrer(),this.surClientDemarre(e)}_exigerEtat(){if(!this._etat)throw Error(`état absent`);return this._etat}_surEtatClient(e){this._etatClient=e,(e===`deconnecte`||e===`indisponible`||e===`session_expiree`)&&(this._deplacements.annulerSurcouches(),this._glisser.annuler(),this._attente=null,this._confirmation=null)}_surInstantane(e){let t=this._etat===null,n=Sn(e);if(t||this._vue===null){let e=this.vueInitiale(n);this._vue=e.vue,this._bandeau=e.bandeau}this._majEtat(n)}_surChangements(e){this._etat&&this._majEtat(jn(this._etat,e))}_surMoi(e){this._etat&&this._majEtat(Mn(this._etat,e))}_majEtat(e){let t=this._etat;this._etat=e,t&&(t.moi.profil!==e.moi.profil||t.moi.membre_id!==e.moi.membre_id)&&(this._bandeau=Nr(e.moi,e).bandeau),e.moi.profil===`ecran`?this._ecranPartage.verifier(e):this._enfant&&this._ecranPartage.oublier();let n=this._glisse;if(n&&t){let r=t.tickets.get(n.ticketId),i=e.tickets.get(n.ticketId);(!i||r&&i.version!==r.version)&&(this._glisser.annuler(),this._glisse=null,this.notifier({titre:w.erreurs.conflitVersion,texte:w.erreurs.glissementAnnule}))}this._apercu&&!e.tickets.has(this._apercu)&&(this._apercu=null,this.notifier({titre:w.erreurs.introuvable,texte:w.apercu.disparu})),this._attente&&!e.tickets.has(this._attente.ticket.id)&&(this._attente=null),this._confirmation&&!e.tickets.has(this._confirmation.id)&&(this._confirmation=null),this._ecranEnfant&&!this._ecranEnfantPermis(this._ecranEnfant,e)&&(this._ecranEnfant=null)}_ecranEnfantPermis(e,t){let n=this._acteur(t);if(e.type===`a-valider`)return n.profil===`parent`;if(e.type===`idee`)return e.envie?Er(n,t.reglages):Tr(n,t.reglages);let r=t.membres.get(e.membreId);return!r||r.role!==`enfant`||t.reglages.etoiles_actives===!1?!1:n.profil===`parent`||n.membreId===e.membreId}notifier(e){let t=++this._numeroNotification;return this._notifications=[...this._notifications,{id:t,...e}],this._armerNotification(t),t}informer(e,t){for(let e of this._notifications)e.info&&this._fermerNotification(e.id);return this.notifier({titre:``,texte:e,info:!0,action:t})}_armerNotification(e){this._minuteriesNotifications.set(e,this.horloge.setTimeout(()=>this._fermerNotification(e),ss))}_suspendreNotification(e){let t=this._minuteriesNotifications.get(e);t!==void 0&&(this.horloge.clearTimeout(t),this._minuteriesNotifications.delete(e))}_reprendreNotification(e){this._notifications.some(t=>t.id===e)&&!this._minuteriesNotifications.has(e)&&this._armerNotification(e)}_notifierRefus(e,t){this._etat&&this._modeEnfantsActif(this._etat)&&T(t)===`limite_en_cours`?this.notifier({titre:``,texte:w.enfants.limiteDouce,doux:!0}):this.notifier(e)}_fermerNotification(e){let t=this._minuteriesNotifications.get(e);t!==void 0&&this.horloge.clearTimeout(t),this._minuteriesNotifications.delete(e),this._notifications=this._notifications.filter(t=>t.id!==e)}_fermerNotifications(){for(let e of this._minuteriesNotifications.values())this.horloge.clearTimeout(e);this._minuteriesNotifications.clear(),this._notifications.length&&(this._notifications=[])}_choisirEnfant(e){this._ecranPartage.choisir(e),this._enfant!==null&&this._enfant!==e&&(this._fermerNotifications(),this._fermerFelicitations()),this._enfant!==e&&(this._ecranEnfant=null),this._enfant=e,this._client&&(this._client.auNomDe=e);let t=this._etat;this._vue=Ar(t?Mr(t)?.id??null:null),this.surEnfantChoisi()}surEnfantChoisi(){}_retourSelecteur(){this._enfant=null,this._client&&(this._client.auNomDe=null),this._glisser.annuler(),this._glisse=null,this._apercu=null,this._attente=null,this._confirmation=null,this._ecranEnfant=null,this._fermerNotifications(),this._fermerFelicitations()}_modeEnfantsActif(e){return si(this.choixModeEnfants(),e.moi,this._vue,e)}_feliciter(e,t,n){let r=this._etat;if(!r)return;let i=++this._numeroFelicitation,a=zo(r,t,e)>n,o=new Map(this._felicitations);o.set(e,{numero:i,etoile:a}),this._felicitations=o;let s=this._minuteriesFelicitations.get(e);s!==void 0&&this.horloge.clearTimeout(s),this._minuteriesFelicitations.set(e,this.horloge.setTimeout(()=>{if(this._minuteriesFelicitations.delete(e),this._felicitations.get(e)?.numero!==i)return;let t=new Map(this._felicitations);t.delete(e),this._felicitations=t},Cs))}_fermerFelicitations(){for(let e of this._minuteriesFelicitations.values())this.horloge.clearTimeout(e);this._minuteriesFelicitations.clear(),this._felicitations.size&&(this._felicitations=/* @__PURE__ */ new Map)}_ouvrirEcranEnfant(e){let t=this._etat;t&&this._ecranEnfantPermis(e,t)&&(this.avantEcranEnfant(),this._apercu=null,this._ecranEnfant=e)}avantEcranEnfant(){}_envoyerIdee(e){return this.ecritureAutorisee()?this._exigerClient().creer({...e}):Promise.reject(this._refusLecture())}_refusLecture(){return{code:`unauthorized`,titre:w.erreurs.refusee,texte:w.carteMurale.apercuLectureSeule}}_envoyerEnvie(e){return this.ecritureAutorisee()?this._exigerClient().proposerEnvie(e):Promise.reject(this._refusLecture())}_ecranPlein(e,t){let n=()=>this._ecranEnfant=null;if(t.type===`a-valider`)return y`<kf-idees-a-valider .ctx=${e} .surRetour=${n}></kf-idees-a-valider>`;let r=t.type===`etoiles`?t.membreId:e.acteur.membreId,i=r?e.etat.membres.get(r):void 0;return i?t.type===`idee`?y`<kf-idee-enfant
        .ctx=${e}
        .membre=${i}
        .envie=${t.envie}
        .envoyerIdee=${e=>this._envoyerIdee(e)}
        .envoyerEnvie=${e=>this._envoyerEnvie(e)}
        .surFermer=${n}
      ></kf-idee-enfant>`:y`<kf-mes-etoiles
      .ctx=${e}
      .membre=${i}
      .enfants=${e.acteur.profil===`parent`?ui(e.etat):[]}
      .envoyerEnvie=${e=>this._envoyerEnvie(e)}
      .surRetour=${n}
      .surChoisir=${e=>this._ouvrirEcranEnfant({type:`etoiles`,membreId:e})}
      .surAutreEnvie=${()=>this._ouvrirEcranEnfant({type:`idee`,envie:!0})}
    ></kf-mes-etoiles>`:x}_prendrePour(e,t){let n=this._etat,r=this._client;if(!n||!r)return;let i=this._acteur(n);if(i.profil===`parent`)this._deplacements.action(e.id,()=>r.assigner(e,[t],e.groupe));else{if(n.moi.profil===`ecran`)this._enfant!==t&&this._choisirEnfant(t);else if(i.membreId!==t)return;vi(i,e,n,t)?this.notifier({titre:``,texte:w.enfants.limiteDouce,doux:!0}):this._deplacements.action(e.id,()=>r.prendre(e))}}_etroit(){return this._largeurEtroite}_acteur(e){return lr(e.moi,this._enfant)}_actif(e,t){return this._etatClient===`abonne`&&e.protocole===1&&!ur(t)&&this.ecritureAutorisee()}_contexte(e){let t=this._acteur(e);return{etat:{...e,tickets:As(e.tickets,this._deplacements.surcouches)},acteur:t,actif:this._actif(e,t),maintenant:this._maintenant,enEnvoi:this._deplacements.enEnvoi,glisse:this._glisse,etroit:this._etroit(),action:e=>this._agir(e)}}_ticketServeur(e){return this._etat?.tickets.get(e)}_apercuRegle(e){return this._exigerClient().apercuRecurrence({recurrence_id:e,nombre:1})}_agir(e){switch(e.type){case`apercu`:this._ouvrirTicket(e.ticketId);return;case`creer`:this._ouvrirCreation(e.statut);return;case`vue`:this._vue=e.vue,this.surVueChoisie();return;case`onglet-mobile`:this._onglet=e.statut;return;case`choisir-enfant`:this._etat?.moi.profil===`ecran`&&this._choisirEnfant(e.membreId);return;case`mes-etoiles`:this._ouvrirEcranEnfant({type:`etoiles`,membreId:e.membreId});return;case`modeles`:return}if(!this.ecritureAutorisee())return;let t=this._ticketServeur(e.ticketId);if(!t||!this._client)return;let n=this._client;switch(e.type){case`prendre`:this._deplacements.action(t.id,()=>n.prendre(t));return;case`rendre`:this._deplacements.action(t.id,()=>n.rendre(t));return;case`valider`:this._deplacements.action(t.id,()=>n.valider(t,e.nature));return;case`ecarter`:if(e.confirme){this._deplacements.action(t.id,()=>n.ecarter(t));return}this._confirmation=t;return;case`deplacer`:this._demanderDeplacement(t,e.statut,void 0,e.felicitation);return;case`prendre-pour`:this._prendrePour(t,e.membreId);return}}surVueChoisie(){}_demanderDeplacement(e,t,n,r){if(t===`en_attente`&&e.statut!==`en_attente`){this._attente={ticket:e,statut:t,ordre:n};return}let i=this._etat;if(r&&i){let a=zo(i,e.id,r);this._deplacements.deplacer({ticket:e,statut:t,ordre:n}).then(t=>{t&&this._feliciter(r,e.id,a)})}else this._deplacements.deplacer({ticket:e,statut:t,ordre:n})}_validerAttente(e){let t=this._attente;this._attente=null,t&&this._deplacements.deplacer({...t,attente:e})}_confirmerEcart(){let e=this._confirmation;this._confirmation=null;let t=this._client;e&&t&&this._deplacements.action(e.id,()=>t.ecarter(e))}_zoneAutorisee(e,t){let n=this._etat,r=this._ticketServeur(e);if(!n||!r)return!1;let i=this._acteur(n);return this._actif(n,i)?t.statut===r.statut?fr(i,r,r.statut):fr(i,r,t.statut)&&!hr(i,r,t.statut,n):!1}_deposer(e,t){let n=this._etat,r=this._ticketServeur(e);if(!t||!n||!r||!this.ecritureAutorisee())return;let i=As(n.tickets,this._deplacements.surcouches),a=t.zone.statut,o,s=t.index;if(t.zone.onglet){if(a!==r.statut){this._demanderDeplacement(r,a,void 0);return}o=this._ticketsColonneAffichee(a).filter(e=>e.id!==r.id),s=o.length}else o=t.zone.cartes.map(e=>i.get(e.id)).filter(e=>e!==void 0&&e.id!==r.id);if(a===r.statut&&o.filter(e=>Nn(e,r)<0).length===s)return;let c=Ns(o.map(e=>e.ordre),s);this._demanderDeplacement(r,a,c)}_ticketsColonneAffichee(e){let t=this._etat,n=this._vue;return!t||!n?[]:Rr({...t,tickets:As(t.tickets,this._deplacements.surcouches)},n,this._maintenant).filter(t=>t.statut===e).sort(Nn)}_bandeaux(e,t){let n=this.versionAttendue();return y`${n&&this.versionModule&&n!==this.versionModule?y`<div class="bandeau alerte" role="status">
          ${w.bandeaux.nouvelleVersion}
          <button type="button" class="bouton primaire" @click=${()=>location.reload()}>
            ${w.bandeaux.recharger}
          </button>
        </div>`:x}
    ${e.protocole===1?x:y`<div class="bandeau erreur" role="status">${w.bandeaux.protocole}</div>`}
    ${t.profil===`lecteur`?y`<div class="bandeau" role="status">
          ${e.moi.membre_archive?w.bandeaux.lectureSeuleArchive:w.bandeaux.lectureSeule}
        </div>`:x}
    ${this._bandeau===`sans_membre`&&t.profil===`parent`&&!t.membreId?y`<div class="bandeau" role="status">${w.bandeaux.sansMembre}</div>`:x}`}_vueGlobale(e,t,n){let{etat:r}=e,i=t.regroupement===`projet`?Br(n,r):t.regroupement===`personne`?Hr(n,r,{membres:Lr(t,r),garderVides:!1,complets:!0}):null;return y`<kf-barre-filtres
        .ctx=${e}
        .vue=${t}
        .compteur=${Zr(n.length,r.reglages)}
      ></kf-barre-filtres>
      <kf-tableau .ctx=${e} .tickets=${n} .couloirs=${i} .statuts=${this.statutsAffiches()}></kf-tableau>`}_contenu(e,t){let n=Pr(e.etat,e.maintenant),r=Rr(e.etat,t,e.maintenant),i=t.type===`personne`?this.ticketsDesProjets(e.etat,n):null;return e.etroit?y`<kf-mobile
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .aPrendre=${i}
        .tickets=${r}
        .onglet=${this._onglet}
        .statuts=${this.statutsAffiches()}
        .projetsProposes=${this.projetsProposes()}
        .avecAValider=${this.avecAValider()}
      ></kf-mobile>`:t.type===`projet`?y`<kf-vue-projet
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
        .statuts=${this.statutsAffiches()}
        .projetsProposes=${this.projetsProposes()}
      ></kf-vue-projet>`:t.type===`personne`?y`<kf-vue-personne
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .aPrendre=${i}
        .tickets=${r}
        .statuts=${this.statutsAffiches()}
        .projetsProposes=${this.projetsProposes()}
        .avecAValider=${this.avecAValider()}
      ></kf-vue-personne>`:this._vueGlobale(e,t,r)}_dialoguesCommuns(e){let t=this._apercu?e.etat.tickets.get(this._apercu):void 0;return y`${t?y`<kf-apercu
          .ctx=${e}
          .ticket=${t}
          .lireRegle=${e=>this._apercuRegle(e)}
          .lienEdition=${this.lienEdition(t,e)}
          .surLienEdition=${e=>this.surLienEdition(e)}
          .surFermer=${()=>this._apercu=null}
        ></kf-apercu>`:x}
    ${this._attente?y`<kf-dialogue-attente
          .ticket=${this._attente.ticket}
          .aujourdhui=${et(this._maintenant)}
          .surValider=${e=>this._validerAttente(e)}
          .surAnnuler=${()=>this._attente=null}
        ></kf-dialogue-attente>`:x}
    ${this._confirmation?y`<kf-confirmation
          .titreTicket=${this._confirmation.titre}
          .surConfirmer=${()=>this._confirmerEcart()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation>`:x}`}_notificationsHtml(){return y`<kf-notifications
      .notifications=${this._notifications}
      .surFermer=${e=>this._fermerNotification(e)}
      .surSuspendre=${e=>this._suspendreNotification(e)}
      .surReprendre=${e=>this._reprendreNotification(e)}
    ></kf-notifications>`}},Xs=[`en_cours`,`a_faire`,`en_attente`];function Zs(e,t,n){let r=pi(e,t);return Xs.filter(e=>n.includes(e)).flatMap(e=>r.filter(t=>t.statut===e))}E(`kf-vue-un-enfant`,class extends k{static properties={ctx:{attribute:!1},tickets:{attribute:!1},membreId:{attribute:!1},felicitations:{attribute:!1},statuts:{attribute:!1},aide:{type:Boolean}};constructor(){super(),this.tickets=[],this.felicitations=/* @__PURE__ */ new Map,this.statuts=H,this.aide=!1}_tete(){let{ctx:e}=this,t=e.etat.membres.get(this.membreId);if(!t)return x;let n=Bo(e.acteur,e.etat,t.id);return y`<div class="tete-un-enfant">
      <kf-avatar .membre=${t} .taille=${72}></kf-avatar>
      <h2 class="prenom-un-enfant">${t.prenom}</h2>
      ${n?y`<button
            type="button"
            class="pastille-etoiles"
            data-membre=${t.id}
            aria-label=${w.enfants.etoiles.pastille(J(n))}
            @click=${()=>e.action({type:`mes-etoiles`,membreId:t.id})}
          >
            ${W(28)}${J(n)}
          </button>`:x}
      <kf-felicitation .felicitation=${this.felicitations.get(t.id)??null}></kf-felicitation>
    </div>`}_jauge(){let{ctx:e}=this,t=Gr(e.etat,this.membreId);if(!t)return x;let n=N(e.etat.membres.get(this.membreId)?.couleur),r=w.enfants;return y`<span class="jauge ${t.atteint?`pleine`:``}" role="img" aria-label=${r.jauge(t.n,t.limite)}>
      ${Array.from({length:t.limite},(e,r)=>y`<span
            class="case-jauge"
            style=${j({borderColor:n,background:r<t.n?n:`var(--kf-surface)`})}
          ></span>`)}<span class="jauge-texte">${r.jaugeCourte(t.n,t.limite)}</span>
    </span>`}_fini(e){let t=this.ctx.etat.projets.get(e.projet),n=P(e.picto),r=n===`emoji`?e.picto:n===`mdi`&&e.picto?y`<kf-icone .icone=${e.picto} .repli=${`•`}></kf-icone>`:t?y`<kf-icone .icone=${t.icone} .repli=${`•`}></kf-icone>`:`•`,i=us(e,this.ctx.etat)===`etoile`;return y`<span class="fini-un-enfant" data-ticket=${e.id}>
      <span class="picto-fini" role="img" title=${e.titre} aria-label=${`${w.unEnfant.fini} ${e.titre}`}
        >${r}</span
      >${i?y`<span class="coin-etoile" role="img" aria-label=${w.enfants.reperes.etoile}>${W(16)}</span>`:x}
    </span>`}_mesTaches(){let{ctx:e}=this,t=w.unEnfant,n=Zs(this.tickets,this.membreId,this.statuts),r=pi(this.tickets,this.membreId),i=this.statuts.includes(`fait`)?r.filter(e=>e.statut===`fait`):[],a=this.statuts.includes(`idee`)?r.filter(e=>e.statut===`idee`).length:0;return y`<section
      class="mes-taches-un-enfant"
      aria-labelledby="kf-titre-mes-taches-un-enfant"
      style=${j({background:`color-mix(in srgb, ${N(e.etat.membres.get(this.membreId)?.couleur)} 10%, var(--kf-surface))`})}
    >
      <div class="tete-mes-taches">
        <h3 id="kf-titre-mes-taches-un-enfant">${t.mesTaches}</h3>
        ${this._jauge()}
      </div>
      ${n.length===0?y`<span class="rien-a-faire-un-enfant">${t.vide}</span>`:y`<div class="lignes-un-enfant">
            ${Y(n,e=>e.id,t=>y`<kf-carte-enfant .ctx=${e} .ticket=${t} .membreCouloir=${this.membreId} .ligne=${!0}></kf-carte-enfant>`)}
          </div>`}
      ${i.length||a?y`<div class="pied-mes-taches">
            ${i.length?y`<span class="titre-fini">${t.fini}</span>${Y(i,e=>e.id,e=>this._fini(e))}`:x}
            <span class="espace"></span>
            ${a?y`<span class="idees-attente">${t.ideesAttendent(a)}</span>`:x}
          </div>`:x}
    </section>`}_aPrendre(){let{ctx:e}=this,t=w.enfants.prendre,n=gi(e.etat,this.tickets).filter(e=>this.statuts.includes(e.statut));return y`<section class="a-prendre-enfants a-prendre-un-enfant" aria-labelledby="kf-titre-a-prendre-un-enfant">
      <h3 id="kf-titre-a-prendre-un-enfant">${t.titre}</h3>
      ${n.length===0?y`<span class="tout-est-pris">${t.vide}</span>`:y`<div class="liste-a-prendre-un-enfant">
            ${Y(n,e=>e.id,t=>y`<kf-carte-enfant
                  .ctx=${e}
                  .ticket=${t}
                  .prendre=${!0}
                  .preneurUnique=${this.membreId}
                ></kf-carte-enfant>`)}
          </div>`}
    </section>`}render(){return this.ctx.etat.membres.get(this.membreId)?y`<div class="un-enfant">
      ${this._tete()}
      <div class="blocs-un-enfant ${this.ctx.etroit?`empile`:``}">${this._mesTaches()}${this._aPrendre()}</div>
      ${this.aide?y`<p class="aide-un-enfant">${w.unEnfant.aide}</p>`:x}
    </div>`:x}});var Qs=o`
  :host {
    /* Pas de fond propre : celui de la carte du tableau de bord. */
    --kf-fond: var(--ha-card-background, var(--card-background-color, #ffffff));
    display: block;
    height: 100%;
    min-height: 0;
    background: transparent;
  }
  ha-card {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    border-radius: var(--ha-card-border-radius, 12px);
    background: var(--ha-card-background, var(--card-background-color, #ffffff));
    color: var(--kf-texte);
  }
  /* Démonstration (ha-card non défini) : les mêmes règles la dessinent. */
  ha-card:not(:defined) {
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--kf-bordure));
    box-shadow: var(--ha-card-box-shadow, none);
  }
  .panneau.carte-murale {
    flex: 1;
    min-height: 0;
    gap: 10px;
    padding: 12px 14px;
    background: transparent;
  }
  .panneau.carte-murale.mode-enfants {
    background: color-mix(in srgb, var(--kf-primaire) 6%, var(--kf-fond));
  }
  .carte-murale > kf-entete,
  .carte-murale > .bandeau {
    flex: none;
  }
  /* Le contenu défile à l'intérieur de la carte (et le glisser le fait défiler). */
  .carte-murale > .contenu {
    flex: 1;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
  }
  .carte-murale .entete h1 {
    font-size: 22px;
  }
  .lien-panneau,
  .lien-edition {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    text-decoration: none;
  }
  .lien-panneau .icone-lien {
    display: inline-flex;
  }
  .bandeau.apercu-editeur {
    font-weight: 600;
  }

  /* Taille compacte (3.6.5) */
  .compacte.carte-murale {
    gap: 6px;
    padding: 6px 8px;
    font-size: 13px;
  }
  .compacte .entete {
    gap: 6px 10px;
  }
  .compacte .entete h1 {
    font-size: 18px;
  }
  .compacte .contenu,
  .compacte kf-vue-projet,
  .compacte kf-vue-personne,
  .compacte kf-mobile {
    gap: 7px;
  }
  .compacte .carte {
    gap: 4px;
    padding: 6px 8px;
    font-size: 13px;
  }
  .compacte .carte .mention {
    display: none;
  }
  .compacte .carte .avatar {
    width: 20px !important;
    height: 20px !important;
    font-size: 9px !important;
  }
  .compacte .colonne {
    gap: 6px;
    padding: 6px;
  }
  /* Mode enfants compact : pictos de 40 px, avatars de couloir de 56 px ;
     les cibles gardent 48 × 48 px (règle de theme-enfants.ts). */
  .compacte .picto-enfant {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    font-size: 24px;
    --mdc-icon-size: 24px;
  }
  .compacte .tete-couloir-enfant .avatar {
    width: 56px !important;
    height: 56px !important;
  }
  .compacte .entete-enfants h1 {
    font-size: 22px;
  }

  /* Cachée (hors de l'écran ou page cachée) : animations en pause. */
  :host([data-cachee]) *,
  :host([data-cachee]) *::before,
  :host([data-cachee]) *::after {
    animation-play-state: paused !important;
  }

  /* « J'ai une idée » et « Mes étoiles » : dialogue plein écran, au-dessus
     du tableau de bord (couche supérieure). */
  dialog.ecran-plein-carte {
    width: 100vw;
    max-width: 100vw;
    height: 100dvh;
    max-height: 100dvh;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: var(--kf-fond);
  }
  dialog.ecran-plein-carte > .panneau {
    min-height: 100%;
    background: color-mix(in srgb, var(--kf-primaire) 6%, var(--primary-background-color, #f3f5f8));
  }
`,$s=[`depart`,`globale`,`projet`,`personne`],ec=[`aucun`,`projet`,`personne`],tc=[`auto`,`oui`,`non`],nc=[`un_enfant`,`couloirs`],rc=[`confortable`,`compacte`],ic=/^[a-z0-9_-]{1,64}$/,Z=Object.freeze({titre:`Kanban`,vue:`depart`,projets:null,membres:null,groupe:null,regroupement:`aucun`,colonnes:[...H],mode_enfants:`auto`,disposition_enfants:`un_enfant`,taille:`confortable`,retour_auto:2,vue_enregistree:null}),ac=Object.freeze({titre:`Kanban`,vue:`depart`,mode_enfants:`auto`,taille:`confortable`,retour_auto:2}),oc=[`type`,`grid_options`,`layout_options`,`view_layout`,`visibility`],sc=[`titre`,`vue`,`projets`,`membres`,`groupe`,`regroupement`,`colonnes`,`mode_enfants`,`disposition_enfants`,`taille`,`retour_auto`,`vue_enregistree`],cc=`Kanban familial : `;function Q(e){return/* @__PURE__ */ Error(cc+e)}function lc(e){return e.length<2?e.join(``):`${e.slice(0,-1).join(`, `)} ou ${e[e.length-1]}`}function uc(e){return typeof e==`object`&&!!e&&!Array.isArray(e)}function dc(e,t,n,r){let i=e[t];if(i===void 0)return r;if(typeof i!=`string`||!n.includes(i))throw Q(`« ${t} » doit valoir ${lc(n)}.`);return i}function fc(e,t){if(typeof t!=`string`||!ic.test(t))throw Q(`« ${e} » : identifiant invalide « ${typeof t==`string`?t:JSON.stringify(t)} » (lettres minuscules, chiffres, _ et -).`);return t}function pc(e,t){let n=e[t];if(n==null)return null;if(!Array.isArray(n)||n.length===0||n.length>50)throw Q(`« ${t} » est une liste de 1 à 50 identifiants.`);let r=n.map(e=>fc(t,e));return[...new Set(r)]}function mc(e){let t=e.colonnes;if(t===void 0)return[...H];let n=`« colonnes » doit lister au moins une colonne parmi ${H.join(`, `)}, sans doublon.`;if(!Array.isArray(t)||t.length===0)throw Q(n);let r=/* @__PURE__ */ new Set;for(let e of t){if(typeof e!=`string`||!H.includes(e)||r.has(e))throw Q(n);r.add(e)}return H.filter(e=>r.has(e))}function hc(e){if(!uc(e))throw Q(`la configuration de la carte doit être un objet.`);let t=e,n=Z.titre;if(t.titre!==void 0){if(typeof t.titre!=`string`||[...t.titre].length>60)throw Q(`« titre » est un texte de 60 caractères au plus.`);n=t.titre}let r=null;t.groupe!==void 0&&t.groupe!==null&&(r=fc(`groupe`,t.groupe));let i=Z.retour_auto;if(t.retour_auto!==void 0){let e=t.retour_auto;if(typeof e!=`number`||!Number.isInteger(e)||e<1||e>30)throw Q(`« retour_auto » est un nombre entier de minutes, de 1 à 30.`);i=e}let a=null;if(t.vue_enregistree!==void 0&&t.vue_enregistree!==null){let e=t.vue_enregistree;if(typeof e!=`string`||e.trim().length===0||[...e].length>40)throw Q(`« vue_enregistree » est un texte de 1 à 40 caractères.`);a=e}return{titre:n,vue:dc(t,`vue`,$s,Z.vue),projets:pc(t,`projets`),membres:pc(t,`membres`),groupe:r,regroupement:dc(t,`regroupement`,ec,Z.regroupement),colonnes:mc(t),mode_enfants:dc(t,`mode_enfants`,tc,Z.mode_enfants),disposition_enfants:dc(t,`disposition_enfants`,nc,Z.disposition_enfants),taille:dc(t,`taille`,rc,Z.taille),retour_auto:i,vue_enregistree:a}}function gc(e){if(!uc(e))return[];let t=/* @__PURE__ */ new Set([...sc,...oc]);return Object.keys(e).filter(e=>!t.has(e))}function _c(e){return e.mode_enfants===`oui`?`allume`:e.mode_enfants===`non`?`eteint`:`auto`}var vc=class{_delaiMs;surExpiration;horloge;maintenant;_derniere=null;_minuterie=null;constructor(e,t,n=We,r=()=>Date.now()){this._delaiMs=e,this.surExpiration=t,this.horloge=n,this.maintenant=r}get delaiMs(){return this._delaiMs}get armee(){return this._minuterie!==null}activite(){this._derniere=this.maintenant(),this._minuterie===null&&this._armer(this._delaiMs)}verifier(){this._derniere!==null&&this.maintenant()-this._derniere>=this._delaiMs&&this._expirer()}arreter(){this._derniere=null,this._annuler()}changerDelai(e){if(e===this._delaiMs||(this._delaiMs=e,this._derniere===null))return;this._annuler();let t=this._derniere+e-this.maintenant();t>0?this._armer(t):this._expirer()}_armer(e){this._minuterie=this.horloge.setTimeout(()=>this._echeance(),e)}_echeance(){if(this._minuterie=null,this._derniere===null)return;let e=this._derniere+this._delaiMs-this.maintenant();e>0?this._armer(e):this._expirer()}_expirer(){this._annuler(),this._derniere=null,this.surExpiration()}_annuler(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}},yc=`/kanban-familial`;function bc(e){return`${yc}/ticket/${encodeURIComponent(e)}/modifier`}function xc(e,t={}){let n=t.remplacer??!1;try{n?history.replaceState(history.state,``,e):history.pushState(null,``,e)}catch{}window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:n},bubbles:!0,composed:!0}))}function Sc(e,t){if(!e.projets)return null;let n=e.projets.filter(e=>{let n=t.projets.get(e);return n!==void 0&&!n.archive});return n.length?n:null}function Cc(e,t){if(!e.membres)return null;let n=e.membres.filter(e=>{let n=t.membres.get(e);return n!==void 0&&!n.archive});return n.length?n:null}function wc(e,t){if(!e.groupe)return null;let n=t.groupes.get(e.groupe);return n&&!n.archive?n.id:null}function Tc(e,t,n){let r=Sc(e,n);switch(e.vue){case`globale`:return{...U(),projets:r,regroupement:e.regroupement};case`projet`:return Or(r?.[0]??Qr(n)[0]?.id??null);case`personne`:{let i=wc(e,n),a=Cc(e,n),o;return o=i?Ar(i):a?{...Ar(null),membres:a}:(t.profil===`parent`||t.profil===`enfant`)&&t.membre_id?kr(t.membre_id):Ar(Mr(n)?.id??ti(n)[0]?.id??null),{...o,projets:r}}default:return{...Nr(t,n).vue,projets:r}}}function Ec(e,t){let n=(e,t)=>{let n=e.get(t);return n===void 0||!!n.archive};return(e.projets??[]).some(e=>n(t.projets,e))||(e.membres??[]).some(e=>n(t.membres,e))||e.groupe!==null&&n(t.groupes,e.groupe)}function Dc(){let e=globalThis.IntersectionObserver;return{document,...typeof e==`function`?{IntersectionObserver:e}:{}}}var Oc=class{hote;surChangement;environnement;_pageVisible=!0;_aLEcran=!0;_visible=!0;_observateur=null;_env=null;_demarree=!1;constructor(e,t,n=Dc){this.hote=e,this.surChangement=t,this.environnement=n}get visible(){return this._visible}demarrer(){if(this._demarree)return;this._demarree=!0;let e=this.environnement();this._env=e,this._pageVisible=e.document.visibilityState!==`hidden`,this._aLEcran=!0,e.document.addEventListener(`visibilitychange`,this._surPage),e.IntersectionObserver&&(this._observateur=new e.IntersectionObserver(this._surIntersection,{threshold:0}),this._observateur.observe(this.hote)),this._visible=!0,this._calculer()}arreter(){this._demarree&&(this._demarree=!1,this._env?.document.removeEventListener(`visibilitychange`,this._surPage),this._env=null,this._observateur?.disconnect(),this._observateur=null,this._pageVisible=!0,this._aLEcran=!0,this._visible=!0)}_surPage=()=>{this._pageVisible=this._env?.document.visibilityState!==`hidden`,this._calculer()};_surIntersection=e=>{let t=e[e.length-1];t&&(this._aLEcran=t.isIntersecting,this._calculer())};_calculer(){let e=this._pageVisible&&this._aLEcran;e!==this._visible&&(this._visible=e,this.surChangement(e))}},kc=6e4,Ac=[`vue`,`projets`,`membres`,`groupe`,`regroupement`];function jc(e,t){return Ac.some(n=>JSON.stringify(e[n])!==JSON.stringify(t[n]))}var Mc=`(max-width: 699px)`;function Nc(){return typeof matchMedia==`function`?matchMedia(Mc).matches:typeof innerWidth==`number`&&innerWidth>0&&innerWidth<700}E(`kf-carte-murale`,class extends Ys{static styles=[$t,Hs,Qs];static properties={preview:{type:Boolean},_config:{state:!0}};inactivite;visibilite;_requeteEtroite=null;_surRotation=()=>this.requestUpdate();constructor(){super(),this.preview=!1,this._config=hc({}),this.inactivite=new vc(this._config.retour_auto*kc,()=>this._retourAuto(),{setTimeout:(e,t)=>this.horloge.setTimeout(e,t),clearTimeout:e=>this.horloge.clearTimeout(e)}),this.visibilite=new Oc(this,e=>this._surVisibilite(e))}setConfig(e){let t=hc(e),n=this._config;this._config=t,this.inactivite.changerDelai(t.retour_auto*kc);let r=this._etat;r&&jc(n,t)&&(this._vue=Tc(t,r.moi,r))}get hass(){return super.hass}set hass(e){let t=this.versionAttendue();super.hass=e,this.versionAttendue()!==t&&this.requestUpdate()}get config(){return this._config}choixModeEnfants(){return _c(this._config)}vueInitiale(e){return{vue:Tc(this._config,e.moi,e),bandeau:Nr(e.moi,e).bandeau}}ecritureAutorisee(){return!this.preview}delaiEcranPartage(){return null}surActivite(){this.preview||this.inactivite.activite()}versionAttendue(){return this._hass?.panels?.[`kanban-familial`]?.config?.version??void 0}statutsAffiches(){return this._config.colonnes}projetsProposes(){return this._etat?Sc(this._config,this._etat):null}ticketsDesProjets(e,t){let n=Sc(this._config,e);return n?t.filter(e=>n.includes(e.projet)):t}avecAValider(){return!1}surVueChoisie(){let e=this._etat;if(!e||!this._vue||this._vue.projets!==null)return;let t=Sc(this._config,e);t&&(this._vue={...this._vue,projets:t})}lienEdition(e,t){return Sr(t.acteur)?bc(e.id):null}surLienEdition(e){this._apercu=null,xc(e)}surEnfantChoisi(){let e=this._etat;e&&(this._vue=Tc(this._config,e.moi,e))}_contexte(e){return{...super._contexte(e),sansCreation:!0}}connectedCallback(){super.connectedCallback(),this.visibilite.demarrer()}disconnectedCallback(){super.disconnectedCallback(),this.visibilite.arreter(),this.inactivite.arreter(),this._suivreLargeur(!1),this.removeAttribute(`data-cachee`)}_surVisibilite(e){e?(this.removeAttribute(`data-cachee`),this._maintenant=/* @__PURE__ */ new Date,this._demarrerRafraichissement(),this.inactivite.verifier()):(this.setAttribute(`data-cachee`,``),this._arreterRafraichissement())}_retourAuto(){this.preview||(this._ecranPartage.enfantChoisi===null?this._retourSelecteur():this._ecranPartage.oublier(),this.revenirALaVue())}revenirALaVue(){let e=this._etat;e&&(this._vue=Tc(this._config,e.moi,e)),this._onglet=`en_cours`;for(let e of this.renderRoot.querySelectorAll(`kf-vue-enfants`))e._pauseDepliee=!1;this._remonter(),this.updateComplete.then(()=>this._remonter())}_remonter(){for(let e of this.renderRoot.querySelectorAll(`[data-defile]`))e.scrollTop=0,e.scrollLeft=0}willUpdate(e){super.willUpdate(e),e.has(`preview`)&&this.preview&&this.inactivite.arreter()}updated(e){super.updated(e),L(this.renderRoot.querySelector(`dialog.ecran-plein-carte`)),this._suivreLargeur(this.isConnected&&this._ecranEnfant!==null)}_suivreLargeur(e){e&&!this._requeteEtroite&&typeof matchMedia==`function`?(this._requeteEtroite=matchMedia(Mc),this._requeteEtroite.addEventListener(`change`,this._surRotation)):!e&&this._requeteEtroite&&(this._requeteEtroite.removeEventListener(`change`,this._surRotation),this._requeteEtroite=null)}_ticketsEnfants(e){return this.ticketsDesProjets(e.etat,Pr(e.etat,e.maintenant))}_dialoguePlein(e){let t=this._ecranEnfant;if(!t)return x;let n=Nc();return y`<dialog class="ecran-plein-carte" aria-label=${w.enfants.titre} @cancel=${e=>{e.preventDefault(),this._ecranEnfant=null}}>
      <div class="panneau mode-enfants ${n?`etroit`:``} ${this._config.taille===`compacte`?`compacte`:``}">
        ${this._ecranPlein({...e,etroit:n},t)}
      </div>
    </dialog>`}_bandeauxCarte(e,t){return y`${this.preview?y`<div class="bandeau apercu-editeur" role="status">${w.carteMurale.apercuLectureSeule}</div>`:x}
    ${e&&t&&Ec(this._config,e)?y`<div class="bandeau alerte" role="status">${w.carteMurale.referencesIntrouvables}</div>`:x}`}render(){let e=this._config,t=this._etroit(),n=this._etat,r=e.titre||w.carteMurale.titre,i=[`panneau`,`carte-murale`,t?`etroit`:``,this._etatClient===`abonne`?``:`hors-ligne`,e.taille===`compacte`?`compacte`:``];if(!n){let n=this._etatClient===`indisponible`?w.etat.nonCharge:this._etatClient===`session_expiree`?w.etat.sessionExpiree:w.etat.chargement;return y`<ha-card role="region" aria-label=${r}>
        <div class=${i.join(` `)}>
          <kf-entete .titre=${e.titre} .menuHA=${!1} .etroit=${t} .etatClient=${this._etatClient}></kf-entete>
          ${this._bandeauxCarte(null,!1)}
          <p class="message-central" role="status">${n}</p>
          ${this._notificationsHtml()}
        </div>
      </ha-card>`}let a=this._contexte(n),o=a.acteur,s=o.profil===`parent`,c=n.moi.profil===`ecran`,l=this._enfant?n.membres.get(this._enfant)??null:null,u=c&&![...n.membres.values()].some(e=>e.role===`enfant`&&!e.archive),d=c&&!this._enfant&&!u,f=u&&!this._enfant?U():this._vue??U(),p=this._modeEnfantsActif(n)&&!u,m=p&&!d&&e.disposition_enfants===`un_enfant`&&o.profil===`enfant`?o.membreId:null,h=p&&!d&&o.profil===`enfant`&&Tr(o,n.reglages)?`simplifie`:``;return p&&i.push(`mode-enfants`),y`<ha-card role="region" aria-label=${r}>
      <div class=${i.join(` `)}>
        <kf-entete
          .titre=${e.titre}
          .menuHA=${!1}
          .lienPanneau=${s}
          .surLienPanneau=${()=>xc(yc)}
          .modeEnfants=${p}
          .interrupteur=${null}
          .horloge=${this.horloge}
          .ctx=${a}
          .vue=${null}
          .etatClient=${this._etatClient}
          .etroit=${t}
          .menuVues=${!1}
          .enfant=${l}
          .ecran=${c}
          .surPasMoi=${()=>this._ecranPartage.oublier()}
          .creation=${h}
          .parametres=${!1}
          .surCreer=${()=>this._ouvrirEcranEnfant({type:`idee`,envie:!1})}
          .aValider=${0}
        ></kf-entete>
        ${this._bandeaux(n,o)} ${this._bandeauxCarte(n,s)}
        <div class="contenu" data-defile>
          ${d?y`<kf-qui-es-tu
                .etat=${n}
                .tickets=${this.ticketsDesProjets(n,[...n.tickets.values()])}
                .enfants=${p}
                .etroit=${t}
                .surChoisir=${e=>this._choisirEnfant(e)}
              ></kf-qui-es-tu>`:m?y`<kf-vue-un-enfant
                  .ctx=${a}
                  .tickets=${this._ticketsEnfants(a)}
                  .membreId=${m}
                  .felicitations=${this._felicitations}
                  .statuts=${e.colonnes}
                  .aide=${c&&e.taille===`confortable`}
                ></kf-vue-un-enfant>`:p?y`<kf-vue-enfants
                    .ctx=${a}
                    .tickets=${this._ticketsEnfants(a)}
                    .enfants=${di(n,f)}
                    .choisi=${o.profil===`enfant`?o.membreId:null}
                    .ecranPartage=${c}
                    .felicitations=${this._felicitations}
                    .statuts=${e.colonnes}
                    .minutesRetour=${e.retour_auto}
                  ></kf-vue-enfants>`:y`${u?y`<div class="bandeau alerte" role="status">${w.ecran.aucunEnfant}</div>`:x}
                  ${this._contenu(a,f)}`}
        </div>
        ${d?x:this._dialoguesCommuns(a)} ${d?x:this._dialoguePlein(a)}
        ${this._notificationsHtml()}
        <div data-fantome></div>
      </div>
    </ha-card>`}});var Pc=`kanban-familial-card-editor`,Fc=/* @__PURE__ */ new Set([`vue`,`projets`,`membres`,`groupe`,`regroupement`]),$=w.editeurCarte;function Ic(){try{return typeof localStorage>`u`?null:localStorage}catch{return null}}function Lc(e){let t=(e??[]).filter(e=>ic.test(e));return t.length?t:null}E(Pc,class extends He{static properties={_brute:{state:!0},_listes:{state:!0},_vues:{state:!0},_retourInvalide:{state:!0}};static styles=o`
    :host {
      display: block;
      color: var(--primary-text-color, #17212c);
      font-size: 14px;
    }
    * {
      box-sizing: border-box;
    }
    fieldset {
      margin: 0 0 12px;
      padding: 6px 12px 12px;
      border: 1px solid var(--divider-color, #dde3ea);
      border-radius: 8px;
    }
    fieldset fieldset {
      margin: 8px 0 0;
      padding: 4px 10px 8px;
    }
    legend {
      padding: 0 4px;
      font-weight: 600;
    }
    .champ {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 8px 0 0;
    }
    .choix {
      display: flex;
      flex-wrap: wrap;
      gap: 2px 16px;
    }
    label.case {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 32px;
    }
    input[type="text"],
    input[type="number"],
    select {
      min-height: 36px;
      padding: 6px 8px;
      border: 1px solid var(--divider-color, #dde3ea);
      border-radius: 6px;
      background: var(--card-background-color, #ffffff);
      color: inherit;
      font: inherit;
    }
    input[type="number"] {
      width: 7em;
    }
    input[aria-invalid="true"] {
      border-color: var(--error-color, #b0304f);
    }
    input[type="checkbox"][aria-disabled="true"] {
      opacity: 0.6;
    }
    .aide {
      color: var(--secondary-text-color, #566373);
      font-size: 12px;
    }
    .erreur,
    .introuvable {
      color: var(--error-color, #b0304f);
    }
    .avertissement {
      margin: 0 0 10px;
      padding: 8px 10px;
      border-radius: 6px;
      background: color-mix(in srgb, var(--warning-color, #b56f00) 14%, transparent);
    }
    .avertissement p {
      margin: 0;
    }
  `;_config=hc({});_hass;_connexion=null;constructor(){super(),this._brute={},this._listes=`attente`,this._vues=null,this._retourInvalide=!1}get config(){return this._config}setConfig(e){let t=hc(e);this._config=t,this._brute={...e},this._retourInvalide=!1}get hass(){return this._hass}set hass(e){this._hass=e;let t=e?.connection??null;t&&t!==this._connexion&&(this._connexion=t,this._lire(t))}async _lire(e){this._listes=`attente`;try{let t=await e.sendMessagePromise({type:`kanban_familial/tableau`});if(e!==this._connexion)return;this._listes={projets:(t?.projets??[]).filter(e=>!e.archive),membres:(t?.membres??[]).filter(e=>!e.archive),groupes:(t?.groupes??[]).filter(e=>!e.archive)}}catch{e===this._connexion&&(this._listes=`injoignable`)}let t=await new Po(e,Ic()).charger();e===this._connexion&&(this._vues=t)}_changer(e){let t={...this._brute},n=`vue_enregistree`in e,r=Object.entries(e);!n&&r.some(([e])=>Fc.has(e))&&r.push([`vue_enregistree`,null]);for(let[e,n]of r){let r=Z[e],i=e in ac;n===null||!i&&JSON.stringify(n)===JSON.stringify(r)?delete t[e]:t[e]=n}this._config=hc(t),this._brute=t,this.dispatchEvent(new CustomEvent(`config-changed`,{detail:{config:{...t}},bubbles:!0,composed:!0}))}_choisirVueEnregistree(e){let t=(this._vues??[]).find(t=>t.id===e);if(!t)return;let n=t.groupe&&ic.test(t.groupe)?t.groupe:null;this._changer({vue:t.type,projets:Lc(t.projets),membres:Lc(t.membres),groupe:n,regroupement:t.regroupement,vue_enregistree:[...t.nom].slice(0,40).join(``).trim()||null})}_basculer(e,t,n,r){let i=new Set(this._config[e]??[]);n?i.add(t):i.delete(t);let a=r.filter(e=>i.has(e));this._changer({[e]:a.length?a:null})}_basculerColonne(e,t){let n=new Set(this._config.colonnes);e.target.checked?n.add(t):n.delete(t),n.size!==0&&this._changer({colonnes:H.filter(e=>n.has(e))})}_garderDerniere(e,t){this._config.colonnes.length===1&&this._config.colonnes[0]===t&&e.preventDefault()}_changerRetour(e){let t=e.target,n=Number(t.value);t.value.trim()===``||!Number.isInteger(n)||n<1||n>30?this._retourInvalide=!0:(this._retourInvalide=!1,this._changer({retour_auto:n}))}_radios(e,t,n,r,i,a={}){return y`<div class="choix">
      ${t.map(t=>y`<label class="case">
          <input
            type="radio"
            name=${e}
            value=${t}
            .checked=${t===r}
            aria-describedby=${a[t]??x}
            @change=${()=>i(t)}
          />${n[t]}
        </label>`)}
    </div>`}_cases(e,t){let n=this._config[e]??[],r=n.filter(e=>!t.some(t=>t.id===e)),i=[...t,...r.map(e=>({id:e,nom:e,introuvable:!0}))],a=i.map(e=>e.id);return y`<div class="choix">
      ${i.map(t=>y`<label class="case">
          <input
            type="checkbox"
            name=${e}
            value=${t.id}
            .checked=${n.includes(t.id)}
            @change=${n=>this._basculer(e,t.id,n.target.checked,a)}
          />${t.nom}${`introuvable`in t?y` <span class="introuvable">${$.introuvable}</span>`:x}
        </label>`)}
    </div>`}_affichage(){let e=this._config;return y`<fieldset>
      <legend>${$.rubriques.affichage}</legend>
      <div class="champ">
        <label for="kf-ed-titre">${$.titreCarte}</label>
        <input
          id="kf-ed-titre"
          type="text"
          maxlength=${60}
          .value=${e.titre}
          aria-describedby="kf-ed-titre-aide"
          @input=${e=>this._changer({titre:e.target.value})}
        />
        <span id="kf-ed-titre-aide" class="aide">${$.titreAide}</span>
      </div>
      <fieldset>
        <legend>${$.taille}</legend>
        ${this._radios(`taille`,rc,$.tailles,e.taille,e=>this._changer({taille:e}))}
      </fieldset>
    </fieldset>`}_vueDepart(){let e=this._config,t=this._vues;return y`<fieldset>
      <legend>${$.rubriques.vue}</legend>
      ${this._radios(`vue`,$s,$.vues,e.vue,e=>this._changer({vue:e}),{depart:`kf-ed-vue-aide`})}
      <span id="kf-ed-vue-aide" class="aide">${$.departAide}</span>
      <div class="champ">
        <label for="kf-ed-vue-enregistree">${$.vueEnregistree}</label>
        ${t&&t.length?y`<select
              id="kf-ed-vue-enregistree"
              aria-describedby=${e.vue_enregistree?`kf-ed-copiee`:x}
              @change=${e=>{let t=e.target,n=t.value;t.value=``,this._choisirVueEnregistree(n)}}
            >
              <option value="" selected>${$.choisirVue}</option>
              ${t.map(e=>y`<option value=${e.id}>${e.nom}</option>`)}
            </select>`:y`<select id="kf-ed-vue-enregistree" disabled aria-describedby="kf-ed-aucune-vue">
                <option>${$.choisirVue}</option>
              </select>
              <span id="kf-ed-aucune-vue" class="aide">${$.aucuneVue}</span>`}
        ${e.vue_enregistree?y`<span id="kf-ed-copiee" class="aide">${$.copiee(e.vue_enregistree)}</span>`:x}
      </div>
    </fieldset>`}_filtres(e){let t=this._config,n=(e?.projets??[]).map(e=>({id:e.id,nom:e.nom})),r=(e?.membres??[]).map(e=>({id:e.id,nom:e.prenom})),i=e?.groupes??[],a=t.groupe!==null&&!i.some(e=>e.id===t.groupe);return y`<fieldset>
      <legend>${$.rubriques.filtres}</legend>
      <fieldset aria-describedby="kf-ed-projets-aide">
        <legend>${$.projets}</legend>
        ${this._cases(`projets`,n)}
        <span id="kf-ed-projets-aide" class="aide">${$.projetsAide}</span>
      </fieldset>
      ${t.vue===`personne`?y`<fieldset aria-describedby="kf-ed-personnes-aide">
              <legend>${$.personnes}</legend>
              ${this._cases(`membres`,r)}
              <span id="kf-ed-personnes-aide" class="aide">${$.personnesAide}</span>
            </fieldset>
            <div class="champ">
              <label for="kf-ed-groupe">${$.groupe}</label>
              <select
                id="kf-ed-groupe"
                @change=${e=>this._changer({groupe:e.target.value||null})}
              >
                <option value="" ?selected=${t.groupe===null}>${$.aucunGroupe}</option>
                ${i.map(e=>y`<option value=${e.id} ?selected=${e.id===t.groupe}>${e.nom}</option>`)}
                ${a?y`<option value=${t.groupe} selected>${t.groupe} ${$.introuvable}</option>`:x}
              </select>
            </div>`:x}
      ${t.vue===`globale`?y`<fieldset>
            <legend>${$.regroupement}</legend>
            ${this._radios(`regroupement`,ec,$.regroupements,t.regroupement,e=>this._changer({regroupement:e}))}
          </fieldset>`:x}
    </fieldset>`}_colonnes(){let e=this._config,t=e.colonnes.length===1?e.colonnes[0]:null;return y`<fieldset aria-describedby="kf-ed-colonnes-aide">
      <legend>${$.rubriques.colonnes}</legend>
      <div class="choix">
        ${H.map(n=>y`<label class="case">
            <input
              type="checkbox"
              name="colonnes"
              value=${n}
              .checked=${e.colonnes.includes(n)}
              aria-disabled=${n===t?`true`:`false`}
              aria-describedby=${n===t?`kf-ed-colonnes-aide`:x}
              @click=${e=>this._garderDerniere(e,n)}
              @change=${e=>this._basculerColonne(e,n)}
            />${w.colonnes[n]}
          </label>`)}
      </div>
      <span id="kf-ed-colonnes-aide" class="aide">${$.auMoinsUne}</span>
    </fieldset>`}_modeEnfants(){let e=this._config;return y`<fieldset>
      <legend>${$.rubriques.modeEnfants}</legend>
      ${this._radios(`mode_enfants`,tc,$.modes,e.mode_enfants,e=>this._changer({mode_enfants:e}),{auto:`kf-ed-mode-aide`})}
      <span id="kf-ed-mode-aide" class="aide">${$.modeAide}</span>
      ${e.mode_enfants===`non`?x:y`<fieldset aria-describedby="kf-ed-disposition-aide">
            <legend>${$.disposition}</legend>
            ${this._radios(`disposition_enfants`,nc,$.dispositions,e.disposition_enfants,e=>this._changer({disposition_enfants:e}))}
            <span id="kf-ed-disposition-aide" class="aide">${$.dispositionAide}</span>
          </fieldset>`}
    </fieldset>`}_tablette(){let e=this._config,t=this._retourInvalide?`kf-ed-retour-aide kf-ed-retour-erreur`:`kf-ed-retour-aide`;return y`<fieldset>
      <legend>${$.rubriques.tablette}</legend>
      <div class="champ">
        <label for="kf-ed-retour">${$.retour}</label>
        <input
          id="kf-ed-retour"
          type="number"
          inputmode="numeric"
          min=${1}
          max=${30}
          step="1"
          .value=${String(e.retour_auto)}
          aria-invalid=${this._retourInvalide?`true`:`false`}
          aria-describedby=${t}
          @change=${e=>this._changerRetour(e)}
        />
        ${this._retourInvalide?y`<span id="kf-ed-retour-erreur" class="erreur" role="alert">${$.retourInvalide}</span>`:x}
        <span id="kf-ed-retour-aide" class="aide">${$.retourAide}</span>
      </div>
    </fieldset>`}render(){let e=gc(this._brute),t=typeof this._listes==`object`?this._listes:null;return y`<form aria-label=${$.titre} @submit=${e=>e.preventDefault()}>
      ${e.length?y`<div class="avertissement" role="status">
            ${e.map(e=>y`<p>${$.cleInconnue(e)}</p>`)}
          </div>`:x}
      ${this._listes===`injoignable`?y`<div class="avertissement" role="status"><p>${$.injoignable}</p></div>`:this._listes===`attente`&&this._connexion?y`<p class="aide" role="status">${$.chargement}</p>`:x}
      ${this._affichage()} ${this._vueDepart()} ${this._filtres(t)} ${this._colonnes()}
      ${this._modeEnfants()} ${this._tablette()}
    </form>`}});function Rc(){try{return typeof localStorage>`u`?null:localStorage}catch{return null}}var zc=class extends Ys{static properties={narrow:{type:Boolean},panel:{attribute:!1},route:{attribute:!1},_courante:{state:!0},_menuVues:{state:!0},_vuesEnregistrees:{state:!0},_fiche:{state:!0},_ecran:{state:!0},_utilisateurs:{state:!0},_erreurComptes:{state:!0},_destinataires:{state:!0},_erreurDestinataires:{state:!0},_choixModeEnfants:{state:!0},_menuModeles:{state:!0},_pageParametres:{state:!0},_brouillonModele:{state:!0}};_applicationEnCours=!1;choisirModele=null;modeleParametres=null;_cheminTraite=null;ouvrirIcones=!1;ouvrirParametres=``;_stockage=null;_chargementVues=Promise.resolve();constructor(){super(),this.narrow=!1,this.panel=void 0,this.route=void 0,this._courante=null,this._menuVues=!1,this._vuesEnregistrees=[],this._fiche=null,this._ecran=`tableau`,this._utilisateurs=null,this._erreurComptes=!1,this._destinataires=null,this._erreurDestinataires=!1,this._choixModeEnfants=ii(Rc()),this._menuModeles=!1,this._pageParametres=``,this._brouillonModele=null}choixModeEnfants(){return this._choixModeEnfants}versionAttendue(){return this.panel?.config?.version}_etroit(){return this.narrow||this._largeurEtroite}surEnfantChoisi(){this._courante=null}surVueChoisie(){this._courante=null}avantEcranEnfant(){this._fiche=null}_boutonModeles(e){return this._acteur(e).profil===`parent`&&e.modeles!==null&&this._ecran!==`parametres`&&!this._ecranEnfant&&!this._modeEnfantsActif(e)}_contexte(e){return{...super._contexte(e),modeles:this._boutonModeles(e),menuModeles:this._menuModeles}}_agir(e){e.type===`modeles`?this._basculerMenuModeles():super._agir(e)}_basculerMenuModeles(){if(this._menuModeles)this._fermerMenuModeles();else{for(let e of this._notifications)e.info&&this._fermerNotification(e.id);this._menuModeles=!0}}_fermerMenuModeles(){this._menuModeles&&(this._menuModeles=!1,this.updateComplete.then(()=>this.renderRoot.querySelector(`[data-modeles]`)?.focus()))}_gererModeles(){this._menuModeles=!1,this._ouvrirParametres(`modeles`)}async appliquerModele(e,t={}){if(!this._applicationEnCours){this._applicationEnCours=!0,this._fermerMenuModeles();try{let n=await this._exigerClient().appel(`modele/appliquer`,{modele_id:e,...t});if(this._etat){let e=this._etat;for(let t of n.tickets)e=wn(e,t);this._majEtat(Cn(e,n.ticket_ids))}let r=n.tickets;this.informer(n.message,r.length?{libelle:w.modeles.annuler,faire:()=>void this._annulerApplication(r)}:void 0)}catch(e){this.notifier(Xe(e,!1))}finally{this._applicationEnCours=!1}}}async _annulerApplication(e){try{let t=await this._exigerClient().appel(`modele/annuler`,{tickets:e.map(e=>({ticket_id:e.id,version:e.version}))});this._etat&&this._majEtat(Cn(this._etat,[])),this.informer(t.message)}catch(e){this.notifier(Xe(e,!1))}}_enregistrerCommeModele(e){let t=this._etat;t&&(this._brouillonModele=Lt(e,et(this._maintenant),t))}_modeleEnregistre(e){this._brouillonModele=null,this.informer(w.modeles.enregistre(e.nom))}surClientDemarre(e){this._stockage=new Po(e,Rc(),this.horloge),e.addEventListener(`ready`,this._surPret),this._chargerVues()}avantArretClient(){this._connexion?.removeEventListener(`ready`,this._surPret)}_surPret=()=>{this._chargerVues()};_chargerVues(){let e=this._stockage;e&&(this._chargementVues=this._chargementVues.then(async()=>{let t=await e.charger();this._stockage===e&&t&&(this._vuesEnregistrees=t)}))}async _vuesPretes(){return await this._chargementVues,this._stockage&&!this._stockage.charge&&(this._chargerVues(),await this._chargementVues),this._stockage?.charge??!1}_surChangements(e){this._etat&&(super._surChangements(e),this._ecran===`parametres`&&e.some(e=>e.collection===`ecrans`||e.collection===`membre`)&&this._chargerUtilisateurs(),this._ecran===`parametres`&&e.some(e=>e.collection===`membre`)&&this._chargerDestinataires())}_majEtat(e){super._majEtat(e),this._ecran===`parametres`&&!Dr(e.moi)&&(this._ecran=`tableau`,this.notifier({titre:w.erreurs.refusee,texte:w.parametres.refuses})),(this._menuModeles||this._brouillonModele)&&!this._boutonModeles(e)&&this._ecran!==`parametres`&&(this._menuModeles=!1,this._brouillonModele=null),this._fiche&&!this._fichePermise(this._fiche,e)&&(this._fiche=null,this.notifier({titre:w.erreurs.refusee,texte:w.fiche.droitsChanges}))}_fichePermise(e,t){let n=this._acteur(t);return e.mode===`edition`?Sr(n):Cr(n)===(e.simplifie?`simplifie`:`complet`)}_retourSelecteur(){super._retourSelecteur(),this._menuVues=!1,this._menuModeles=!1,this._brouillonModele=null,this._fiche=null}_basculerModeEnfants(){let e=this._etat;if(!e)return;let t=ci(this._modeEnfantsActif(e));ai(Rc(),t),this._choixModeEnfants=t}_modeEnfantsAuto(){ai(Rc(),`auto`),this._choixModeEnfants=`auto`}_creation(e,t,n){let r=Cr(t);return r===`simplifie`?n?Tr(t,e.reglages)?`simplifie`:``:wr(t,e,[`idee`,`a_faire`]).length?`simplifie`:``:r??``}_creer(e,t,n){t.profil===`parent`?this._ouvrirCreation(`a_faire`):n?this._ouvrirEcranEnfant({type:`idee`,envie:!1}):this._ouvrirCreation(wr(t,e,[`idee`,`a_faire`])[0]??`idee`)}_ouvrirTicket(e){let t=this._etat;t&&t.tickets.has(e)&&(Sr(this._acteur(t))?this._fiche={mode:`edition`,ticketId:e}:this._apercu=e)}_ouvrirCreation(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(!wr(n,t,[e]).length)return;let r=this._vue,i=r?.type===`projet`?r.projets?.[0]??null:null;this._fiche={mode:`creation`,statut:e,projet:qi(t,i),simplifie:Cr(n)===`simplifie`}}_fermerFiche(e){this._fiche===e&&(this._fiche=null,e.mode===`edition`&&this.updateComplete.then(()=>{this.renderRoot.querySelector(`[data-carte][data-ticket="${e.ticketId}"]`)?.focus()}))}_apiFiche(){let e=()=>this._exigerClient();return{creer:t=>e().creer(t),modifier:(t,n,r)=>e().modifier(t,n,r),valider:(t,n)=>e().valider(t,n),ecarter:t=>e().ecarter(t),archiver:t=>e().archiver(t),supprimer:t=>e().supprimer(t),creerRecurrence:t=>e().creerRecurrence(t),modifierRecurrence:(t,n,r)=>e().modifierRecurrence(t,n,r),activerRecurrence:(t,n,r)=>e().activerRecurrence(t,n,r),apercuRecurrence:t=>e().apercuRecurrence(t)}}_ouvrirCarteDepuisParametres(e){this._ecran=`tableau`,this._ouvrirTicket(e)}_ouvrirParametres(e=``){this._ecran=`parametres`,this._pageParametres=e,this._menuModeles=!1,this._fiche=null,this._apercu=null,this._ecranEnfant=null,this._chargerUtilisateurs(),this._chargerDestinataires()}async _chargerDestinataires(){let e=this._client;if(e)try{this._destinataires=await e.destinatairesNotifications(),this._erreurDestinataires=!1}catch{this._erreurDestinataires=!0}}async _testerNotification(e){let t=await this._exigerClient().testerNotification(e);return this._chargerDestinataires(),t}updated(e){super.updated(e),this.toggleAttribute(`data-mode-enfants`,this.renderRoot.querySelector(`.panneau.mode-enfants`)!==null)}willUpdate(e){super.willUpdate(e),(e.has(`route`)||e.has(`_etat`))&&this._traiterLien()}_traiterLien(){let e=this.route,t=e?.path??``,n=/^\/ticket\/([^/?#]+)(\/modifier)?\/?$/.exec(t);if(!n){this._cheminTraite=null;return}if(t===this._cheminTraite||!this._etat)return;this._cheminTraite=t;let r=n[1];try{r=decodeURIComponent(r)}catch{}this._etat.tickets.has(r)?(this._ecran=`tableau`,this._fiche=null,n[2]?this._ouvrirTicket(r):this._apercu=r):this.notifier({titre:w.erreurs.introuvable,texte:w.lien.absent}),this._revenirAuPrefixe(e?.prefix)}_revenirAuPrefixe(e){let t=e||`/kanban-familial`;try{history.replaceState(history.state,``,t)}catch{}window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:!0},bubbles:!0,composed:!0}))}async _chargerUtilisateurs(){let e=this._client;if(!e)return null;try{let t=await e.lecture(`utilisateurs`);return this._utilisateurs=t?.utilisateurs??[],this._erreurComptes=!1,this._utilisateurs}catch{return this._erreurComptes=!0,null}}_choisirOnglet(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(e.startsWith(`enr:`)){this._ouvrirVueEnregistree(e.slice(4));return}let r;r=e===`globale`?U():e===`projet`?Or(Qr(t)[0]?.id??null):e===`mes-taches`&&n.membreId||n.membreId&&!n.ecranPartage?kr(n.membreId):Ar(Mr(t)?.id??ti(t)[0]?.id??null),this._vue=r,this._courante=null}_ouvrirVueEnregistree(e){let t=this._etat,n=this._vuesEnregistrees.find(t=>t.id===e);t&&n&&(this._vue=No(n,t),this._vue.type===`projet`&&!this._vue.projets&&(this._vue={...this._vue,projets:Qr(t)[0]?[Qr(t)[0].id]:null}),this._courante=e,this._menuVues=!1)}async _sauverVues(e){let t=this._stockage,n=!1;if(await this._vuesPretes()&&t&&this._stockage===t){let r=this._vuesEnregistrees,i=e(r);this._vuesEnregistrees=i,n=await t.enregistrer(i),!n&&this._vuesEnregistrees===i&&(this._vuesEnregistrees=r)}return n?null:(this._menuVues||this.notifier({titre:w.erreurs.erreur,texte:w.vues.nonEnregistree}),w.vues.nonEnregistree)}async _enregistrerVue(e){let t=this._vue;if(!t)return null;if(!await this._vuesPretes())return w.vues.nonEnregistree;let n=ko(e,this._vuesEnregistrees);if(n)return n;let r=jo(e,t),i=await this._sauverVues(e=>[...e,r]);return i||(this._courante=r.id),i}_epinglerVue(e){return this._sauverVues(t=>t.map(t=>t.id===e?{...t,epinglee:!t.epinglee}:t))}async _supprimerVue(e){let t=await this._sauverVues(t=>t.filter(t=>t.id!==e));return!t&&this._courante===e&&(this._courante=null),t}_dialogues(e){let t=this._fiche;return y`${t?y`<kf-fiche
          .ctx=${e}
          .demande=${t}
          .ticket=${t.mode===`edition`?this._etat?.tickets.get(t.ticketId):void 0}
          .simplifie=${t.mode===`creation`&&t.simplifie}
          .aujourdhui=${et(this._maintenant)}
          .ouvrirIcones=${this.ouvrirIcones}
          .api=${this._apiFiche()}
          .surEnregistrerModele=${t.mode===`edition`&&this._acteur(e.etat).profil===`parent`&&e.etat.modeles?e=>this._enregistrerCommeModele(e):null}
          .surFermer=${()=>this._fermerFiche(t)}
        ></kf-fiche>`:x}
    ${this._brouillonModele?y`<kf-fiche-modele
          .ctx=${e}
          .modele=${null}
          .initial=${this._brouillonModele}
          .etats=${this._hass?.states??null}
          .dialogue=${!0}
          .appel=${(e,t)=>this._exigerClient().appel(e,t)}
          .surEnregistre=${e=>this._modeleEnregistre(e)}
          .surFermer=${()=>this._brouillonModele=null}
        ></kf-fiche-modele>`:x}
    ${this._menuModeles&&e.modeles?y`<kf-menu-modeles
          .ctx=${e}
          .modeles=${ht(e.etat)}
          .choisirInitial=${this.choisirModele}
          .surAppliquer=${(e,t)=>void this.appliquerModele(e,t)}
          .surGerer=${()=>this._gererModeles()}
          .surFermer=${()=>this._fermerMenuModeles()}
        ></kf-menu-modeles>`:x}
    ${this._dialoguesCommuns(e)}
    ${this._menuVues?y`<kf-menu-vues
          .vues=${this._vuesEnregistrees.filter(t=>Mo(t,e.etat))}
          .surEnregistrer=${e=>this._enregistrerVue(e)}
          .surOuvrir=${e=>this._ouvrirVueEnregistree(e)}
          .surEpingler=${e=>this._epinglerVue(e)}
          .surSupprimer=${e=>this._supprimerVue(e)}
          .surFermer=${()=>this._menuVues=!1}
        ></kf-menu-vues>`:x}`}render(){let e=this._etroit(),t=this._etat,n=`panneau ${e?`etroit`:``} ${this._etatClient===`abonne`?``:`hors-ligne`}`;if(!t){let t=this._etatClient===`indisponible`?w.etat.nonCharge:this._etatClient===`session_expiree`?w.etat.sessionExpiree:w.etat.chargement;return y`<div class=${n}>
        <kf-entete .etroit=${e} .etatClient=${this._etatClient}></kf-entete>
        <p class="message-central" role="status">${t}</p>
        ${this._notificationsHtml()}
      </div>`}let r=this._contexte(t),i=r.acteur,a=t.moi.profil===`ecran`,o=this._enfant?t.membres.get(this._enfant)??null:null,s=a&&![...t.membres.values()].some(e=>e.role===`enfant`&&!e.archive),c=a&&!this._enfant&&!s,l=s&&!this._enfant?U():this._vue??U(),u=this._ecran===`parametres`&&Dr(t.moi),d=this._modeEnfantsActif(t)&&!s,f=d&&!u&&!c;return y`<div class="${n} ${d&&!u?`mode-enfants`:``}">
      <kf-entete
        .modeEnfants=${d&&!u}
        .interrupteur=${u?null:li(t.moi,d)}
        .horloge=${this.horloge}
        .surModeEnfants=${()=>this._basculerModeEnfants()}
        .retourAuto=${t.moi.profil===`parent`&&!u&&this._choixModeEnfants!==`auto`}
        .surRetourAuto=${()=>this._modeEnfantsAuto()}
        .ctx=${r}
        .vue=${c||u?null:l}
        .epinglees=${this._vuesEnregistrees.filter(e=>e.epinglee&&Mo(e,t))}
        .courante=${this._courante}
        .etatClient=${this._etatClient}
        .etroit=${e}
        .menuVues=${!a&&!u}
        .enfant=${o}
        .ecran=${a}
        .surOnglet=${e=>this._choisirOnglet(e)}
        .surRecherche=${e=>{this._vue&&={...this._vue,recherche:e}}}
        .surMenuVues=${()=>this._menuVues=!0}
        .surPasMoi=${()=>this._ecranPartage.oublier()}
        .creation=${c||u?``:this._creation(t,i,d)}
        .parametres=${Dr(t.moi)&&!u}
        .surCreer=${()=>this._creer(t,i,d)}
        .modeles=${r.modeles??!1}
        .menuModeles=${this._menuModeles}
        .surModeles=${()=>this._basculerMenuModeles()}
        .surParametres=${()=>this._ouvrirParametres()}
        .aValider=${i.profil===`parent`&&!u?ts(t.tickets.values()).length:0}
        .surAValider=${()=>this._ouvrirEcranEnfant({type:`a-valider`})}
      ></kf-entete>
      ${this._bandeaux(t,i)}
      <div class="contenu">
        ${!u&&!c&&this._ecranEnfant?this._ecranPlein(r,this._ecranEnfant):u?y`<kf-parametres
              .ctx=${r}
              .utilisateurs=${this._utilisateurs}
              .erreurComptes=${this._erreurComptes}
              .destinataires=${this._destinataires}
              .erreurDestinataires=${this._erreurDestinataires}
              .tester=${e=>this._testerNotification(e)}
              .personnes=${In(this._hass?.states)}
              .etats=${this._hass?.states??null}
              .appel=${(e,t)=>this._exigerClient().appel(e,t)}
              .lireComptes=${()=>this._chargerUtilisateurs()}
              .ouvrirCarte=${e=>this._ouvrirCarteDepuisParametres(e)}
              .lireApercu=${e=>this._exigerClient().apercuRecurrence(e)}
              .ouvrir=${this.ouvrirParametres}
              .page=${this._pageParametres}
              .modeleOuvert=${this.modeleParametres}
              .surPage=${e=>this._pageParametres=e}
              .surRetour=${()=>this._ecran=`tableau`}
            ></kf-parametres>`:c?y`<kf-qui-es-tu
                .etat=${t}
                .enfants=${d}
                .etroit=${e}
                .surChoisir=${e=>this._choisirEnfant(e)}
              ></kf-qui-es-tu>`:f?y`<kf-vue-enfants
                  .ctx=${r}
                  .tickets=${Pr(r.etat,r.maintenant)}
                  .enfants=${di(t,l)}
                  .choisi=${i.profil===`enfant`?i.membreId:null}
                  .ecranPartage=${a}
                  .felicitations=${this._felicitations}
                ></kf-vue-enfants>`:y`${s?y`<div class="bandeau alerte" role="status">${w.ecran.aucunEnfant}</div>`:x}
                ${this._contenu(r,l)}`}
      </div>
      ${c||u?x:this._dialogues(r)}
      ${this._notificationsHtml()}
      <div data-fantome></div>
    </div>`}};E(`kanban-familial-panel`,zc);export{zc as KanbanFamilialPanel,Gs as LARGEUR_ETROITE_PX,Ws as PROTOCOLE,Ks as lireVersionModule};