var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=/* @__PURE__ */ new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,h=globalThis,ee=h.trustedTypes,te=ee?ee.emptyScript:``,ne=h.reactiveElementPolyfillSupport,g=(e,t)=>e,re={toAttribute(e,t){switch(t){case Boolean:e=e?te:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},ie=(e,t)=>!l(e,t),ae={attribute:!0,type:String,converter:re,reflect:!1,useDefault:!1,hasChanged:ie};Symbol.metadata??=Symbol(`metadata`),h.litPropertyMetadata??=/* @__PURE__ */ new WeakMap;var _=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=ae){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??ae}static _$Ei(){if(this.hasOwnProperty(g(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(g(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(g(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=/* @__PURE__ */ new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=/* @__PURE__ */ new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=/* @__PURE__ */ new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=/* @__PURE__ */ new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?re:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?re:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??ie)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=/* @__PURE__ */ new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=/* @__PURE__ */ new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=/* @__PURE__ */ new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};_.elementStyles=[],_.shadowRootOptions={mode:`open`},_[g(`elementProperties`)]=/* @__PURE__ */ new Map,_[g(`finalized`)]=/* @__PURE__ */ new Map,ne?.({ReactiveElement:_}),(h.reactiveElementVersions??=[]).push(`2.1.2`);var oe=globalThis,se=e=>e,ce=oe.trustedTypes,le=ce?ce.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,ue=`$lit$`,v=`lit$${Math.random().toFixed(9).slice(2)}$`,de=`?`+v,fe=`<${de}>`,y=document,pe=()=>y.createComment(``),me=e=>e===null||typeof e!=`object`&&typeof e!=`function`,he=Array.isArray,ge=e=>he(e)||typeof e?.[Symbol.iterator]==`function`,_e=`[ 	
\f\r]`,ve=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ye=/-->/g,be=/>/g,b=RegExp(`>|${_e}(?:([^\\s"'>=/]+)(${_e}*=${_e}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),xe=/'/g,Se=/"/g,Ce=/^(?:script|style|textarea|title)$/i,x=(e=>(t,...n)=>({_$litType$:e,strings:t,values:n}))(1),S=Symbol.for(`lit-noChange`),C=Symbol.for(`lit-nothing`),we=/* @__PURE__ */ new WeakMap,w=y.createTreeWalker(y,129);function Te(e,t){if(!he(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return le===void 0?t:le.createHTML(t)}var Ee=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=ve;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===ve?c[1]===`!--`?o=ye:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=b):(Ce.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=b):o=be:o===b?c[0]===`>`?(o=i??ve,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?b:c[3]===`"`?Se:xe):o===Se||o===xe?o=b:o===ye||o===be?o=ve:(o=b,i=void 0);let d=o===b&&e[t+1].startsWith(`/>`)?` `:``;a+=o===ve?n+fe:l>=0?(r.push(s),n.slice(0,l)+ue+n.slice(l)+v+d):n+v+(l===-2?t:d)}return[Te(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},De=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=Ee(t,n);if(this.el=e.createElement(l,r),w.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=w.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(ue)){let t=u[o++],n=i.getAttribute(e).split(v),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?Ae:r[1]===`?`?je:r[1]===`@`?Me:E}),i.removeAttribute(e)}else e.startsWith(v)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(Ce.test(i.tagName)){let e=i.textContent.split(v),t=e.length-1;if(t>0){i.textContent=ce?ce.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],pe()),w.nextNode(),c.push({type:2,index:++a});i.append(e[t],pe())}}}else if(i.nodeType===8){if(i.data===de)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(v,e+1))!==-1;)c.push({type:7,index:a}),e+=v.length-1}}a++}}static createElement(e,t){let n=y.createElement(`template`);return n.innerHTML=e,n}};function T(e,t,n=e,r){if(t===S)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=me(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=T(e,i._$AS(e,t.values),i,r)),t}var Oe=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??y).importNode(t,!0);w.currentNode=r;let i=w.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new ke(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new Ne(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=w.nextNode(),a++)}return w.currentNode=y,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},ke=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=C,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=T(this,e,t),me(e)?e===C||e==null||e===``?(this._$AH!==C&&this._$AR(),this._$AH=C):e!==this._$AH&&e!==S&&this._(e):e._$litType$===void 0?e.nodeType===void 0?ge(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==C&&me(this._$AH)?this._$AA.nextSibling.data=e:this.T(y.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=De.createElement(Te(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new Oe(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=we.get(e.strings);return t===void 0&&we.set(e.strings,t=new De(e)),t}k(t){he(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(pe()),this.O(pe()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=se(e).nextSibling;se(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},E=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=C,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(/* @__PURE__ */ new String),this.strings=n):this._$AH=C}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=T(this,e,t,0),a=!me(e)||e!==this._$AH&&e!==S,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=T(this,r[n+o],t,o),s===S&&(s=this._$AH[o]),a||=!me(s)||s!==this._$AH[o],s===C?e=C:e!==C&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===C?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},Ae=class extends E{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===C?void 0:e}},je=class extends E{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==C)}},Me=class extends E{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=T(this,e,t,0)??C)===S)return;let n=this._$AH,r=e===C&&n!==C||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==C&&(n===C||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ne=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){T(this,e)}},Pe={M:ue,P:v,A:de,C:1,L:Ee,R:Oe,D:ge,V:T,I:ke,H:E,N:je,U:Me,B:Ae,F:Ne};(0,oe.litHtmlPolyfillSupport)?.(De,ke),(oe.litHtmlVersions??=[]).push(`3.3.3`);var Fe=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new ke(t.insertBefore(pe(),e),e,void 0,n??{})}return i._$AI(e),i},Ie=globalThis,D=class extends _{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Fe(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return S}};D._$litElement$=!0,D.finalized=!0,Ie.litElementHydrateSupport?.({LitElement:D}),(0,Ie.litElementPolyfillSupport)?.({LitElement:D}),(Ie.litElementVersions??=[]).push(`4.2.2`);var Le={setTimeout:(e,t)=>setTimeout(e,t),clearTimeout:e=>clearTimeout(e)},O={titre:`Kanban familial`,colonnes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`En attente`,fait:`Fait`},colonnesCourtes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`Attente`,fait:`Fait`},indications:{idee:`à valider`},vues:{globale:`Globale`,projet:`Par projet`,personne:`Par personne`,mesTaches:`Mes tâches`,menu:`Vues`,choisir:`Vue affichée`,enregistrer:`Enregistrer la vue actuelle…`,nom:`Nom de la vue`,valider:`Enregistrer`,ouvrir:`Ouvrir`,epingler:`Épingler`,desepingler:`Désépingler`,supprimer:`Supprimer`,aucune:`Aucune vue enregistrée.`,nomVide:`Donnez un nom à la vue.`,nomLong:`40 caractères au plus.`,tropDeVues:`20 vues au plus : supprimez-en une d'abord.`,nonEnregistree:`Vue non enregistrée.`,fermer:`Fermer`},filtres:{groupe:`Filtres`,projets:`Projets`,personnes:`Personnes`,toutLeMonde:`Tout le monde`,regrouper:`Regrouper`,aucun:`Aucun`,projet:`Projet`,personne:`Personne`,rechercher:`Rechercher un ticket`,afficher:`Afficher`,tousLesProjets:`Tous les projets`,couloirs:`Couloirs`,parPersonne:`Par personne`},carte:{prioritaire:`Prioritaire`,enRetard:`En retard`,aPrendre:`à prendre`,proposeePar:e=>`Proposée par ${e}`,ideeProposee:`Idée proposée`,relance:e=>`relance le ${e}`,aRelancer:e=>`à relancer depuis le ${e}`,faitLe:e=>`fait le ${e}`,avec:e=>`avec ${e}`,plus:e=>`+${e}`,projetInconnu:`Projet inconnu`,archive:`archivé`,envoi:`Envoi…`,ouvrir:e=>`${e} : ouvrir l'aperçu`},actions:{prendre:`Je m'en occupe`,prendreEcran:`C'est moi !`,rendre:`Je le rends`,rendreEcran:`Pas moi`,valider:`Valider`,ecarter:`Écarter`,go:`Go`,goLong:`Commencer`,fini:`Fini`,finiLong:`Marquer comme fait`,deplacerVers:`Déplacer vers…`,fermer:`Fermer`,annuler:`Annuler`},confirmation:{titre:`Écarter cette idée ?`,texte:`Elle sera archivée.`},attente:{titre:e=>`Mettre en attente : ${e}`,motif:`Motif`,exemple:`Plombier le 4 déc.`,relance:`Relancer le`,valider:`Mettre en attente`,motifObligatoire:`Le motif est obligatoire.`},apercu:{titre:`Aperçu du ticket`,projet:`Projet`,statut:`Statut`,assignes:`Responsables`,groupe:`Groupe`,priorite:`Priorité`,echeance:`Échéance`,attente:`En attente`,relance:`Relance`,etiquettes:`Étiquettes`,description:`Description`,creePar:e=>`Créé par ${e}`,creeParAutomatisation:`Créé par une automatisation`,aRelancer:`à relancer`,creeLe:e=>`Créé le ${e}`,majLe:e=>`Modifié le ${e}`,faitLe:e=>`Fait le ${e}`,priorites:{basse:`Basse`,normale:`Normale`,haute:`Haute`},groupeAPrendre:e=>`${e} · à prendre`,personne:`Personne`,disparu:`Ce ticket n'est plus sur le tableau.`},personne:{aPrendre:e=>`À prendre par le groupe ${e}`,aPrendreAide:`Le premier qui clique en devient responsable.`,aValider:`À valider`,rienAValider:`Rien à valider.`,ideeDe:e=>/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Idée d'${e}`:`Idée de ${e}`,enCours:(e,t)=>`${e} en cours sur ${t}`,resume:(e,t,n)=>`${e} en cours · ${t} à faire · ${n} en attente`,aPrendreCouloir:e=>`${e} · à prendre`,sansResponsable:`Sans responsable`},projet:{onglets:`Projet affiché`,resume:(e,t)=>`${e} ticket${e>1?`s`:``} · ${t} idée${t>1?`s`:``} à valider`,avancement:`Avancement`,faits:(e,t)=>`${e} / ${t} faits`,aucun:`Aucun projet.`},mobile:{menu:`Menu de Home Assistant`,colonnes:`Colonnes`,vide:`Rien ici pour l'instant.`},compteur:(e,t)=>`${e} ticket${e>1?`s`:``} · Fait : ${t}`,faitsRecents:e=>`${e} derniers jours`,faitsTous:`tous`,indicationFait:e=>`${e} jours`,etat:{chargement:`Chargement du tableau…`,deconnecte:`Connexion perdue · reconnexion…`,indisponible:`Kanban indisponible`,nonCharge:`Le Kanban familial n'est pas chargé dans Home Assistant.`,sessionExpiree:`Session expirée : rechargez la page.`},bandeaux:{lectureSeule:`Lecture seule : votre compte n'est lié à aucun membre.`,lectureSeuleArchive:`Lecture seule : votre membre est archivé ; un parent peut le réactiver.`,sansMembre:`Vous n'êtes lié à aucun membre : « Mes tâches » n'est pas disponible.`,nouvelleVersion:`Une nouvelle version du Kanban est disponible.`,recharger:`Recharger`,protocole:`Version du serveur incompatible : rechargez la page.`},ecran:{quiEsTu:`Qui es-tu ?`,note:`Écran partagé : ce que tu fais ensuite est noté à ton nom.`,taches:e=>`${e} tâche${e>1?`s`:``}`,aucunEnfant:`Aucun enfant n'est encore enregistré. Un parent peut en ajouter dans les Paramètres.`,tuEs:e=>`Tu es ${e}`,pasMoi:`Ce n'est pas moi`},erreurs:{refusee:`Action refusée`,limite:`Limite atteinte`,conflitVersion:`Ticket modifié ailleurs`,conflitVersionTexte:`Ce ticket vient d'être modifié sur un autre écran. Il a été remis à jour : recommencez si besoin.`,impossible:`Action impossible`,introuvable:`Introuvable`,indisponible:`Kanban indisponible`,connexionPerdue:`Connexion perdue`,deplacementPerdu:`Le déplacement n'a pas été enregistré.`,actionPerdue:`L'action n'a pas été enregistrée.`,erreur:`Erreur`,inattendue:`Erreur inattendue.`,glissementAnnule:`Ce ticket vient d'être modifié sur un autre écran.`,limiteMessage:e=>`Limite atteinte : ${e} ticket${e>1?`s`:``} en cours au maximum.`},notifications:{fermer:`Fermer le message`,region:`Messages`},archives:{mot:`archivé`,mention:e=>`${e} (archivé)`},natures:{obligatoire:`Obligatoire`,coup_de_main:`Coup de main`,coupDeMainEtoile:`Coup de main ★`,choisiParUnParent:`choisie par un parent`,etoile:`Coup de main`,etoileTitre:`Coup de main : rapporte une étoile à l'enfant qui le finit`},creation:{nouveauTicket:`Nouveau ticket`,jaiUneIdee:`J'ai une idée`,plusColonne:e=>`Nouveau ticket dans ${e}`,ideeColonne:`Proposer une idée`,flottant:`Nouveau ticket`},fiche:{titreFiche:`Ticket`,fermer:`Fermer la fiche`,titre:`Titre`,titreExemple:`Réparer la fuite du lavabo`,colonne:`Colonne`,motif:`En attente de quoi ? (obligatoire)`,motifExemple:`Plombier le 4 décembre`,relance:`Relancer le`,assignes:`Assigné à`,ouGroupe:`ou un groupe`,projet:`Projet`,archive:`archivé`,echeance:`Échéance`,heure:`Heure`,priorite:`Priorité`,nature:`Nature`,natureAide:`seul un coup de main rapporte une étoile à l'enfant qui le finit`,natureProjet:(e,t)=>`Prérempli avec celle du projet (${e} : ${t.toLowerCase()}). Réservé aux parents.`,natureIdee:`Valeur du projet, appliquée à la validation. Réservé aux parents.`,natureTicket:`Réservé aux parents.`,picto:`Picto`,pictoAide:`facultatif : à côté du titre sur les cartes, en grand en mode enfants`,chercherIcone:`Chercher une icône`,aucun:`Aucun`,pictoChoisi:`Picto du ticket`,pictoActuel:e=>`Picto actuel : ${e}`,repeter:`Répéter`,bientot:`bientôt`,description:`Description`,ecrire:`Écrire`,apercu:`Aperçu`,apercuVide:`Rien à afficher.`,etiquettes:`Étiquettes`,ajouterEtiquette:`+ Ajouter`,nouvelleEtiquette:`Nouvelle étiquette`,retirerEtiquette:e=>`Retirer l'étiquette ${e}`,historique:(e,t,n,r=!1)=>`${e?`Créé par ${e} le ${t}`:r?`Créé par une automatisation le ${t}`:`Créé le ${t}`} · Modifié le ${n}`,enregistrer:`Enregistrer`,annuler:`Annuler`,supprimer:`Supprimer`,archiver:`Archiver`,valider:`Valider`,ecarter:`Écarter`,envoi:`Envoi…`,modifieAilleurs:`Ce ticket vient d'être modifié sur un autre écran.`,nonEnregistre:`Vos changements n'ont pas été enregistrés.`,recharger:`Recharger`,votreTexte:`Votre texte (à recopier si besoin)`,disparu:`Ce ticket n'est plus sur le tableau.`,connexionPerdue:`Connexion perdue : le ticket n'a pas été enregistré.`,droitsChanges:`Vos droits ont changé : la fiche s'est fermée sans rien enregistrer.`,choixIdee:`Ce que tu proposes`,cestUneIdee:`C'est une idée`,jeMenOccupe:`Je m'en occupe`,ideePartie:`Ton idée est partie ! Un parent va la regarder.`,ticketCree:`C'est noté !`,confirmer:{ecarter:`Écarter cette idée ? Elle sera archivée.`,archiver:`Archiver ce ticket ? Il quitte le tableau et reste dans l'historique.`,supprimer:`Supprimer définitivement ce ticket ? Préférez Archiver pour garder l'historique.`,boutonEcarter:`Écarter`,boutonArchiver:`Archiver`,boutonSupprimer:`Supprimer définitivement`,abandonner:`Abandonner les changements ?`,boutonAbandonner:`Abandonner`},erreurs:{titreVide:`Le titre est obligatoire.`,motifVide:`Le motif est obligatoire en attente.`,heureSansDate:`Une heure demande une date.`,picto:`Un seul émoji, ou une icône mdi:nom.`,projetVide:`Choisissez un projet.`,tropLong:e=>`${e} caractères au plus.`,tropEtiquettes:e=>`${e} étiquettes au plus.`,etiquetteLongue:e=>`${e} caractères au plus par étiquette.`}},icones:{titre:`Chercher une icône`,recherche:`Rechercher (balai, dents, chien…)`,aucune:`Aucune icône trouvée.`,utiliser:e=>`Utiliser ${e}`,picker:`Toutes les icônes de Home Assistant`},parametres:{entree:`Paramètres`,titre:`Paramètres du Kanban`,reserve:`Réservé aux parents`,retour:`← Tableau`,archiver:`Archiver`,reactiver:`Réactiver`,ouvertsAReassigner:`Tickets ouverts à réassigner ou à finir :`,etAutres:e=>`… et ${e} autre${e>1?`s`:``}`,archives:{titre:`Archivés`,membres:`Membres`,groupes:`Groupes`,aide:`Un membre ou un groupe archivé n'apparaît plus dans les choix. Son historique reste.`,reactiverNom:e=>`Réactiver ${e}`,afficher:`Afficher les archivés`,masquer:`Masquer les archivés`},refuses:`Paramètres réservés aux parents.`,chargement:`Chargement des comptes…`,erreurComptes:`Impossible de lire les comptes Home Assistant.`,enregistrer:`Enregistrer`,annuler:`Annuler`,supprimer:`Supprimer`,modifier:`Modifier`,nomVide:`Le nom est obligatoire.`,membres:{titre:`Membres`,ajouter:`+ Ajouter un membre`,nouveau:`Nouveau membre`,prenom:`Prénom`,prenomVide:`Le prénom est obligatoire.`,role:`Rôle`,parent:`Parent`,enfant:`Enfant`,couleur:`Couleur`,couleurLibre:`Autre couleur`,avatar:`Avatar`,initiales:`Initiales`,avatarActuel:`Avatar actuel`,kawaii:`Avatars kawaii`,kawaiiAide:`Le cercle prend la couleur du membre.`,personne:`Personne Home Assistant`,aucune:`Aucune`,personneTexte:`person.nom (facultatif)`,compte:`Compte Home Assistant`,aucunCompte:`Aucun`,sansCompte:`Pas de compte, utilise la tablette`,enfantSansCompte:`Les enfants n'ont pas de compte : ils utilisent l'écran partagé.`,delier:`Délier`,lieA:e=>`Lié au compte ${e}`,soiMeme:`C'est votre membre : rôle, compte et suppression sont bloqués.`,historique:`A un historique : archivez-le plutôt.`,historiqueAide:`Archivez-le plutôt : il disparaît des choix, son historique reste et vous pourrez le réactiver.`,confirmerArchivage:e=>`Archiver ${e} ? Ce membre disparaît des choix et ses capteurs sont retirés. Son historique reste ; vous pourrez le réactiver.`,soiArchiver:`C'est votre membre : vous ne pouvez pas l'archiver.`,confirmerSuppression:e=>`Supprimer ${e} ?`,modifierNom:e=>`Modifier ${e}`,telephones:e=>`Notifications : ${e} téléphone${e>1?`s`:``}`,aucunTelephone:`Notifications : aucun téléphone`,raisons:{ecran:`écran partagé`,desactive:`désactivé`,lie:`déjà lié à un membre`,inexistant:`inexistant`}},groupes:{titre:`Groupes`,creer:`+ Créer un groupe`,nom:`Nom`,membres:`Membres`,regles:{parent:`automatique : rôle Parent`,enfant:`automatique : rôle Enfant`,tous:`automatique`,libre:`choisis`},parDefaut:`Groupe par défaut : seul son nom se change.`,confirmerSuppression:e=>`Supprimer le groupe ${e} ?`,refusAide:`Réassignez ses tickets, ou archivez le groupe.`,confirmerArchivage:e=>`Archiver le groupe ${e} ? Il disparaît des choix ; ses membres ne changent pas. Vous pourrez le réactiver.`,modifierNom:e=>`Modifier le groupe ${e}`},projets:{titre:`Projets`,nouveau:`+ Nouveau projet`,nom:`Nom`,icone:`Icône`,couleur:`Couleur`,ouverts:e=>`${e} ouvert${e>1?`s`:``}`,archive:`archivé`,natureParDefaut:`Tâches par défaut`,natureLibelle:e=>`Nature par défaut des tâches du projet ${e}`,note:`La nature par défaut préremplit chaque nouveau ticket du projet ; un parent peut la changer ticket par ticket. Seuls les coups de main rapportent des étoiles aux enfants.`,archiver:`Archiver`,desarchiver:`Désarchiver`,archiverPlutot:`Archiver ce projet`,entite:e=>`Liste Home Assistant : ${e}`,confirmerSuppression:e=>`Supprimer le projet ${e} ?`,modifierNom:e=>`Modifier le projet ${e}`},options:{titre:`Options`,ecrans:`Écrans partagés`,comptesDeclares:`Comptes déclarés`,aucunCompte:`Aucun compte disponible.`,compteEcran:`écran partagé · droits d'un enfant`,compteLecteur:`non administrateur · lecture seule`,nonConforme:e=>`non conforme : ${e}`,raisons:{inexistant:`inexistant`,desactive:`désactivé`,systeme:`compte système`,admin:`administrateur`,lie:`lié à un membre`},confirmerAjout:e=>`Déclarer ${e} écran partagé ? Il aura les droits d'un enfant et agira au nom de l'enfant choisi.`,confirmerRetrait:e=>`Retirer ${e} des écrans partagés ? Il ne pourra plus que lire le tableau.`,confirmerRetraitAdmin:e=>`Retirer ${e} des écrans partagés ? Il retrouvera les droits d'un parent (administrateur Home Assistant).`,confirmerRetraitLie:(e,t)=>`Retirer ${e} des écrans partagés ? Il retrouvera les droits de ${t}.`,confirmer:`Confirmer`,droits:`Droits`,droitsTexte:`Ceux d'un enfant : proposer une idée, prendre et déplacer ses tickets.`,quiAgit:`Qui agit`,quiAgitTexte:`L'enfant qui touche son avatar (« C'est moi »). C'est son nom qui reste dans l'historique.`,rappel:`Seuls les parents ont un compte Home Assistant. Tout parent gère les membres, groupes, projets et réglages, même s'il n'est pas administrateur de Home Assistant. Un administrateur non lié à un membre est traité comme un parent ; tout autre compte non lié ne peut que lire.`,enfantsCreent:`Les enfants créent des tickets directement`,enfantsCreentAide:`Désactivé par défaut : leurs ajouts arrivent dans Idées.`,faitsVisibles:`Tickets faits visibles pendant`,faitsVisiblesAide:`Puis ils passent dans l'historique.`,faitsTousVisibles:`Les tickets faits restent visibles.`,jours:`jours`,limite:`Limite d'en-cours des enfants`,limiteAide:`Pour les enfants seulement. Un parent peut la dépasser.`,parEnfant:`par enfant`,borne:(e,t)=>`Entre ${e} et ${t}.`},notifications:{titre:`Notifications aux parents`,companion:`sur l'app Companion`,famille:`Pour toute la famille`,parents:`Pour chaque parent`,types:{assignation:{libelle:`Un ticket confié à un parent`,aide:`Ou un ticket de son groupe, s'il n'est encore à personne.`,court:`Confié`},fait_enfant:{libelle:`Un enfant a fini une tâche`,aide:`Les parents sont prévenus, sauf celui qui l'a passée en Fait.`,court:`Fini`},idee:{libelle:`Une idée attend d'être validée`,aide:`Le lien ouvre l'idée : la valider ou l'écarter.`,court:`Idée`},relance:{libelle:`Relance d'un ticket en attente`,aide:`Le jour de sa date de relance, à 8 h.`,court:`Relance`}},telephones:e=>`${e} téléphone${e>1?`s`:``}`,sansLien:`sans lien vers le ticket`,aucunTelephone:`Aucun téléphone trouvé : renseignez sa personne (person.*) dans sa fiche, ou liez son compte, puis installez l'app Companion.`,chargement:`Recherche des téléphones…`,erreurLecture:`Impossible de lire les téléphones des parents.`,coupeFamille:`coupé pour toute la famille`,choixDe:e=>`Notifications de ${e}`,caseDe:(e,t)=>`${e} : ${t}`,tester:`Envoyer un test`,testerDe:e=>`Envoyer un test à ${e}`,envoi:`Envoi…`,testEnvoye:e=>`Test envoyé à ${e} téléphone${e>1?`s`:``}.`,testErreur:e=>`Échec de l'envoi : ${e}.`,aucunParent:`Aucun parent actif.`}},lien:{absent:`Ce ticket n'est plus sur le tableau.`},recurrence:{ticketRecurrent:`Ticket récurrent`,frequences:{une_fois:`Une fois`,jour:`Chaque jour`,semaine:`Chaque semaine`,mois:`Chaque mois`},desactiveIdee:`Une idée se répète une fois validée.`,desactiveFait:`Ce ticket est fait.`,desactiveColonneFait:`Une carte mise dans « Fait » ne se répète pas : choisissez une autre colonne.`,desactiveColonneIdee:`Une idée se répète une fois validée : choisissez une autre colonne.`,elleRevient:`Elle revient`,bases:{dates_fixes:`À dates fixes`,apres_fin:`Après avoir été finie`},basesAide:{dates_fixes:`Les poubelles, le lundi et le jeudi`,apres_fin:`Changer les draps, 2 semaines après`},intervalle:`Intervalle`,tousLes:e=>e===`semaine`?`Toutes les`:`Tous les`,unite:(e,t)=>e===`jour`?t>1?`jours`:`jour`:e===`semaine`?t>1?`semaines`:`semaine`:`mois`,moins:`Moins`,plus:`Plus`,jours:`Les jours`,joursCourts:[`L`,`M`,`M`,`J`,`V`,`S`,`D`],joursLongs:[`lundi`,`mardi`,`mercredi`,`jeudi`,`vendredi`,`samedi`,`dimanche`],jourDuMois:`Le jour du mois`,le:`le`,duMois:`du mois`,dernierJour:`dernier jour`,commenceLe:`Commence le`,aFaireAvant:`À faire avant`,aFaireAvantAide:`facultatif : l'heure de l'échéance de chaque carte`,qui:`Qui la fait à chaque fois`,modes:{tour_de_role:`À tour de rôle`,ensemble:`Tous ensemble`,premier:`Le premier qui la prend`},membres:`Les personnes`,groupe:`Le groupe`,ordre:`Ordre :`,avancer:e=>`Avancer ${e}`,reculer:e=>`Reculer ${e}`,sarrete:`S'arrête`,fins:{jamais:`Jamais`,le:`À une date`,apres:`Après un nombre de fois`},dateFin:`Date de fin`,nombreFois:`Nombre de fois`,fois:`fois`,resume:`Résumé et prochaines dates`,calcul:`Calcul…`,ligneDatesFixes:`Si elle n'est pas faite à temps, la carte reste en retard et ne se dédouble pas.`,exempleApresFin:e=>`Exemple : finie aujourd'hui, elle revient le ${e}${e.endsWith(`.`)?``:`.`}`,plusAucune:`Plus aucune carte : la fin est atteinte.`,recalculer:`Recalculer aussi la carte ouverte`,recalculerAide:`Sa date suit la nouvelle règle ; qui la fait aussi, si elle n'est pas commencée.`,mentionPartages:`Les changements du titre, du picto, du projet, de la nature et de la description valent aussi pour les prochaines cartes.`,colonneFixee:`Une tâche récurrente commence dans « À faire ».`,cetteCarte:`Cette carte`,cetteFois:`Cette fois`,tousLesJours:e=>e>1?`Tous les ${e} jours`:`Tous les jours`,toutesLesSemaines:e=>e>1?`Toutes les ${e} semaines`:`Toutes les semaines`,tousLesMois:e=>e>1?`Tous les ${e} mois`:`Tous les mois`,leJour:e=>`le ${e}`,leJourDuMois:e=>e===-1?`le dernier jour`:e===1?`le 1er`:`le ${e}`,apresFinie:(e,t)=>`${e} ${t===`jour`?e>1?`jours`:`jour`:t===`semaine`?e>1?`semaines`:`semaine`:`mois`} après avoir été finie`,avant:e=>`, avant ${e}`,resumeTour:e=>`, à tour de rôle : ${e}`,resumeEnsemble:e=>`, tous ensemble : ${e}`,resumePremier:e=>`, pour le premier du groupe ${e} qui la prend`,jusquau:e=>`, jusqu'au ${e}`,nFois:e=>`, ${e} fois`,et:`et`,erreurs:{jours:`Choisis au moins un jour.`,membres:`Choisis au moins une personne.`,groupe:`Choisis le groupe qui pourra la prendre.`,finDate:`Choisis la date de fin.`,finNombre:`De 1 à 999 fois.`,intervalle:`De 1 à 99.`,debut:`Choisis la date de début.`},historique:(e,t)=>e?`Créée par ${e} le ${t}`:`Créée le ${t}`,dejaFaite:e=>e===0?`Pas encore faite`:e===1?`Déjà faite 1 fois`:`Déjà faite ${e} fois`,carteNumero:e=>`Carte n° ${e}`,carteNumeroCourt:e=>`carte n° ${e}`,prochaine:(e,t)=>t?`Prochaine : ${e}, ${t}`:`Prochaine : ${e}`,derniereFois:`Dernière fois`,arretee:`Répétition arrêtée`,termineeLe:e=>`Répétition terminée le ${e}`,terminee:`Répétition terminée`,creeeParLaRepetition:`Créée par la répétition`,arreter:`Arrêter la répétition`,reprendre:`Reprendre la répétition`,confirmerArreter:`Arrêter ? La carte ouverte reste ; les suivantes ne seront plus créées.`,boutonArreter:`Arrêter`,confirmerSupprimer:e=>`Supprimer cette carte ? La suivante sera créée : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,confirmerArchiver:e=>`Archiver cette carte ? La suivante sera créée : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,lesDeux:e=>e===2?`les deux`:`les ${e}`,premierQuiLaPrend:`le premier qui la prend`,titreParametres:`Tâches récurrentes`,aucune:`Aucune tâche récurrente. Choisissez « Chaque jour », « Chaque semaine » ou « Chaque mois » dans la fiche d'un ticket.`,etats:{active:`active`,arretee:`arrêtée`,terminee:e=>`terminée le ${e}`},arreterCourt:`Arrêter`,reprendreCourt:`Reprendre`,reprendreRegle:e=>`Reprendre « ${e} »`,repriseAide:`Sa fin est atteinte : choisissez une nouvelle fin pour la reprendre.`,repriseConflitVersion:`Cette répétition a changé entre-temps. Vérifiez la fin, puis réessayez.`,annuler:`Annuler`,supprimer:`Supprimer`,confirmerSupprimerRegle:`Supprimer la règle ? Les cartes déjà créées restent, sans la répétition.`,boutonSupprimerRegle:`Supprimer la règle`,ouvrirCarte:`Ouvrir la carte`,ouvrirCarteDe:e=>`Ouvrir la carte « ${e} »`}};function Re(e,t){if(e&&typeof e==`object`&&t in e)return e[t]}function ze(e){return e&&typeof e==`object`&&`error`in e?e.error:void 0}function k(e){if(typeof e==`number`)return e;for(let t of[e,ze(e)]){let e=Re(t,`code`);if(typeof e==`string`||typeof e==`number`)return e}}function Be(e){for(let t of[e,ze(e)]){let e=Re(t,`champs`);if(Array.isArray(e))return e.filter(e=>typeof e==`string`)}return[]}function Ve(e){for(let t of[e,ze(e)]){let e=Re(t,`message`);if(typeof e==`string`&&e.trim())return e}}function He(e,t=!0){let n=k(e),r=Ve(e),i=O.erreurs;switch(n){case`unauthorized`:case`invalid_format`:return{titre:i.refusee,texte:r??i.inattendue};case`limite_en_cours`:return{titre:i.limite,texte:r??i.inattendue};case`version_conflict`:return{titre:i.conflitVersion,texte:i.conflitVersionTexte};case`conflict`:return{titre:i.impossible,texte:r??i.inattendue};case`not_found`:return{titre:i.introuvable,texte:r??i.inattendue};case`not_loaded`:return{titre:i.indisponible,texte:O.etat.nonCharge};case 3:return{titre:i.connexionPerdue,texte:t?i.deplacementPerdu:i.actionPerdue};default:return{titre:i.erreur,texte:r??i.inattendue}}}var A=`kanban_familial`,Ue=[1e3,2e3,5e3,1e4,3e4],We=class{connexion;observateur;horloge;_etat=`arrete`;_desabonner=null;_generation=0;_essais=0;_minuterie=null;auNomDe=null;_surPret=()=>this._pret();_surDeconnecte=()=>this._deconnecte();_surErreurReconnexion=()=>this._sessionExpiree();constructor(e,t,n=Le){this.connexion=e,this.observateur=t,this.horloge=n}get etat(){return this._etat}demarrer(){this._etat===`arrete`&&(this.connexion.addEventListener(`ready`,this._surPret),this.connexion.addEventListener(`disconnected`,this._surDeconnecte),this.connexion.addEventListener(`reconnect-error`,this._surErreurReconnexion),this._essais=0,this._abonner())}arreter(){if(this._etat===`arrete`)return;this.connexion.removeEventListener(`ready`,this._surPret),this.connexion.removeEventListener(`disconnected`,this._surDeconnecte),this.connexion.removeEventListener(`reconnect-error`,this._surErreurReconnexion),this._annulerMinuterie(),this._generation+=1;let e=this._desabonner;this._desabonner=null,e&&e().catch(()=>void 0),this._changerEtat(`arrete`)}_changerEtat(e){this._etat!==e&&(this._etat=e,this.observateur.surEtat(e))}async _abonner(){this._annulerMinuterie();let e=++this._generation;this._desabonner=null,this._etat!==`deconnecte`&&this._etat!==`indisponible`&&this._changerEtat(`connexion`);try{let t=await this.connexion.subscribeMessage(t=>{e===this._generation&&this._recevoir(t)},{type:`${A}/subscribe`},{resubscribe:!1});if(e!==this._generation){t().catch(()=>void 0);return}this._desabonner=t}catch(t){if(e!==this._generation)return;let n=k(t);if(n===3){this._changerEtat(`deconnecte`);return}n===`not_loaded`&&this._changerEtat(`indisponible`),this._planifier()}}_recevoir(e){switch(e.type){case`instantane`:{let{type:t,...n}=e;this._essais=0,this.observateur.surInstantane(n),this._changerEtat(`abonne`);break}case`changements`:this.observateur.surChangements(e.changements),e.changements.some(e=>e.collection===`membre`||e.collection===`ecrans`)&&this._relireMoi();break;case`fin`:this._generation+=1,this._desabonner?.().catch(()=>void 0),this._desabonner=null,this._changerEtat(`indisponible`),this._planifier()}}async _relireMoi(){try{let e=await this.connexion.sendMessagePromise({type:`${A}/tableau`});e?.moi&&this._etat!==`arrete`&&this.observateur.surMoi(e.moi)}catch{}}_planifier(){this._annulerMinuterie();let e=Ue[Math.min(this._essais,Ue.length-1)];this._essais+=1,this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this._abonner()},e)}_annulerMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}_pret(){this._etat!==`arrete`&&this._etat!==`session_expiree`&&(this._essais=0,this._abonner())}_deconnecte(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`deconnecte`))}_sessionExpiree(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`session_expiree`))}async appel(e,t={}){let n={type:`${A}/${e}`,...t};return this.auNomDe&&(n.au_nom_de=this.auNomDe),this.connexion.sendMessagePromise(n)}lecture(e){return this.connexion.sendMessagePromise({type:`${A}/${e}`})}async commande(e,t){let n=await this.appel(e,t);return n?.ticket&&this.observateur.surTicket(n.ticket),n?.ticket}creer(e){return this.commande(`ticket/creer`,e)}modifier(e,t,n){return this.commande(`ticket/modifier`,{ticket_id:e,version:t,...n})}archiver(e){return this.commande(`ticket/archiver`,{ticket_id:e.id,version:e.version})}async supprimer(e){await this.appel(`ticket/supprimer`,{ticket_id:e.id,version:e.version})}deplacer(e,t,n,r){let i={ticket_id:e.id,version:e.version,statut:t};return n!==void 0&&(i.ordre=n),r!==void 0&&(i.attente=r),this.commande(`ticket/deplacer`,i)}prendre(e){return this.commande(`ticket/prendre`,{ticket_id:e.id,version:e.version})}rendre(e){return this.commande(`ticket/rendre`,{ticket_id:e.id,version:e.version})}valider(e,t){let n={ticket_id:e.id,version:e.version};return t!==void 0&&(n.nature=t),this.commande(`ticket/valider`,n)}ecarter(e){return this.commande(`ticket/ecarter`,{ticket_id:e.id,version:e.version})}async archiverMembre(e,t=!0){await this.appel(`membre/archiver`,{membre_id:e,archive:t})}async archiverGroupe(e,t=!0){await this.appel(`groupe/archiver`,{groupe_id:e,archive:t})}async destinatairesNotifications(){return(await this.lecture(`notifications/destinataires`))?.destinataires??[]}async _recurrence(e,t){let n=await this.appel(`recurrence/${e}`,t);return n?.ticket&&this.observateur.surTicket(n.ticket),n}creerRecurrence(e){return this._recurrence(`creer`,e)}modifierRecurrence(e,t,n){return this._recurrence(`modifier`,{recurrence_id:e,version:t,...n})}activerRecurrence(e,t,n){return this._recurrence(`activer`,{recurrence_id:e,version:t,active:n})}async supprimerRecurrence(e,t){await this.appel(`recurrence/supprimer`,{recurrence_id:e,version:t})}apercuRecurrence(e){return this.connexion.sendMessagePromise({type:`${A}/recurrence/apercu`,...e})}testerNotification(e){return this.connexion.sendMessagePromise({type:`${A}/notifications/tester`,membre_id:e})}},j={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Ge=e=>(...t)=>({_$litDirective$:e,values:t}),Ke=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},{I:qe}=Pe,Je=e=>e,Ye=e=>e.strings===void 0,Xe=()=>document.createComment(``),Ze=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new qe(r.insertBefore(Xe(),i),r.insertBefore(Xe(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=Je(e).nextSibling;Je(r).insertBefore(e,i),e=t}}}return n},M=(e,t,n=e)=>(e._$AI(t,n),e),Qe={},$e=(e,t=Qe)=>e._$AH=t,et=e=>e._$AH,tt=e=>{e._$AR(),e._$AA.remove()},nt=(e,t,n)=>{let r=/* @__PURE__ */ new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},N=Ge(class extends Ke{constructor(e){if(super(e),e.type!==j.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=et(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=M(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=M(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=M(i[d],a[m]),Ze(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=M(i[f],a[p]),Ze(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=nt(o,p,m),u=nt(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=Ze(e,i[d]);M(t,a[p]),c[p]=t}else c[p]=M(n,a[p]),Ze(e,i[d],n),i[t]=null;p++}else tt(i[f]),f--}else tt(i[d]),d++;for(;p<=m;){let t=Ze(e,c[m+1]);M(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&tt(e)}return this.ut=o,$e(e,c),S}});function P(e,t){customElements.get(e)||customElements.define(e,t)}var F=class extends D{createRenderRoot(){return this}},rt=8e3;P(`kf-notifications`,class extends F{static properties={notifications:{attribute:!1}};surFermer=()=>void 0;constructor(){super(),this.notifications=[]}render(){return x`<div class="notifications" role="alert" aria-live="assertive" aria-label=${O.notifications.region}>
      ${N(this.notifications,e=>e.id,e=>x`<div class="notification">
          <span class="texte"><strong>${e.titre}</strong><span>${e.texte}</span></span>
          <button
            type="button"
            class="bouton-icone"
            aria-label=${O.notifications.fermer}
            @click=${()=>this.surFermer(e.id)}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
            </svg>
          </button>
        </div>`)}
    </div>`}});var it=`important`,at=` !`+it,I=Ge(class extends Ke{constructor(e){if(super(e),e.type!==j.ATTRIBUTE||e.name!==`style`||e.strings?.length>2)throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.")}render(e){return Object.keys(e).reduce((t,n)=>{let r=e[n];return r==null?t:t+`${n=n.includes(`-`)?n:n.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g,`-$&`).toLowerCase()}:${r};`},``)}update(e,[t]){let{style:n}=e.element;if(this.ft===void 0)return this.ft=new Set(Object.keys(t)),this.render(t);for(let e of this.ft)t[e]??(this.ft.delete(e),e.includes(`-`)?n.removeProperty(e):n[e]=null);for(let e in t){let r=t[e];if(r!=null){this.ft.add(e);let t=typeof r==`string`&&r.endsWith(at);e.includes(`-`)||t?n.setProperty(e,t?r.slice(0,-11):r,t?it:``):n[e]=r}}return S}}),L=[`idee`,`a_faire`,`en_cours`,`en_attente`,`fait`],ot=[`assignation`,`fait_enfant`,`idee`,`relance`];function st(e,t){return e.profil===`ecran`?t?{profil:`enfant`,membreId:t,ecranPartage:!0}:{profil:`ecran`,membreId:null,ecranPartage:!1}:{profil:e.profil,membreId:e.membre_id,ecranPartage:!1}}function ct(e){return e.profil===`lecteur`||e.profil===`ecran`}var lt=[`a_faire`,`en_cours`,`en_attente`,`fait`];function R(e,t,n){return e.profil===`parent`?!0:e.profil!==`enfant`||!e.membreId?!1:t.assignes.includes(e.membreId)&&lt.includes(t.statut)&&lt.includes(n)}function ut(e,t){let n=0;for(let r of e.tickets.values())r.statut===`en_cours`&&r.assignes.includes(t)&&(n+=1);return n}function dt(e,t){return e.profil!==`enfant`||!e.membreId||!t.reglages.limite_en_cours_active?!1:ut(t,e.membreId)>=t.reglages.limite_en_cours}function ft(e,t,n,r){return n!==`en_cours`||t.statut===`en_cours`?!1:dt(e,r)}var pt=[`a_faire`,`en_cours`,`en_attente`];function mt(e,t,n){if(e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId||!t.groupe||t.assignes.length>0||!pt.includes(t.statut))return!1;let r=n.groupes.get(t.groupe);return!(!r||r.archive||!r.membres.includes(e.membreId)||t.statut===`en_cours`&&dt(e,n))}function ht(e,t){return e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId?!1:t.groupe!==null&&t.pris_par===e.membreId&&t.assignes.length===1&&t.assignes[0]===e.membreId&&t.statut===`a_faire`}function gt(e,t){return e.profil===`parent`&&t.statut===`idee`}var _t=gt;function vt(e,t,n,r){return r.filter(r=>r!==t.statut&&R(e,t,r)&&!ft(e,t,r,n))}function yt(e){return e.profil===`parent`}function bt(e){return e.profil===`parent`?`complet`:e.profil===`enfant`&&e.membreId?`simplifie`:null}function xt(e,t,n){let r=bt(e);return r===`complet`?[...n]:r===`simplifie`?n.filter(e=>e===`idee`||e===`a_faire`&&t.reglages.enfants_creent_directement):[]}function St(e){return e.administration&&e.profil===`parent`}var Ct=3e5,wt=864e5,Tt=e=>String(e).padStart(2,`0`);function Et(e){return`${e.getFullYear()}-${Tt(e.getMonth()+1)}-${Tt(e.getDate())}`}function Dt(e){return`${Tt(e.getHours())}:${Tt(e.getMinutes())}`}function z(e){let[t,n,r]=e.split(`-`).map(Number);return new Date(t,(n??1)-1,r??1)}function Ot(e,t){return Math.round((z(t).getTime()-z(e).getTime())/wt)}function kt(e,t){if(e.statut===`fait`||!e.echeance)return!1;let n=Et(t);return e.echeance.date<n?!0:e.echeance.date>n?!1:e.echeance.heure!==null&&e.echeance.heure<Dt(t)}var At=new Intl.DateTimeFormat(`fr-FR`,{weekday:`long`}),jt=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`short`}),Mt=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`long`,year:`numeric`});function Nt(e){return jt.format(z(e.slice(0,10)))}function Pt(e){return jt.format(new Date(e))}function Ft(e){return Mt.format(new Date(e))}function It(e,t){let n=Ot(Et(t),e);return n===0?`aujourd'hui`:n===1?`demain`:n===-1?`hier`:n>1&&n<=6?At.format(z(e)):Nt(e)}function Lt(e,t){let n=It(e.date,t);return e.heure?`${n} à ${e.heure}`:n}function Rt(e,t){return e.statut!==`en_attente`||!e.attente?.relance_le?!1:!!e.attente.relance_faite||e.attente.relance_le<=Et(t)}function zt(e,t,n,r){if(!n||e.statut!==`fait`||!e.fait_le)return!1;let i=new Date(e.fait_le).getTime();return!Number.isNaN(i)&&t.getTime()-i>r*wt}var Bt=/^mdi:[a-z0-9-]+$/,Vt=`\\p{Extended_Pictographic}[\\uFE0E\\uFE0F]?[\\u{1F3FB}-\\u{1F3FF}]?(?:[\\u{E0020}-\\u{E007E}]+\\u{E007F})?`,Ht=RegExp(`^(?:${Vt}(?:\\u200D${Vt})*|[\\u{1F1E6}-\\u{1F1FF}]{2}|[0-9#*]\\uFE0F?\\u20E3)$`,`u`);function Ut(e){let t=Intl.Segmenter;return t?[...new t(`fr`,{granularity:`grapheme`}).segment(e)].length:+!!e}function Wt(e){return typeof e==`string`?Bt.test(e)?!0:[...e].length<=32&&Ht.test(e)&&Ut(e)===1:!1}function Gt(e){return!e||!Wt(e)?null:e.startsWith(`mdi:`)?`mdi`:`emoji`}function Kt(e){return Bt.test(e)}var qt=1e4;function Jt(e,t){return e.projets.get(t)?.nature_par_defaut??`coup_de_main`}function Yt(e,t){return t&&e.projets.get(t)&&!e.projets.get(t)?.archive?t:[...e.projets.values()].find(e=>!e.archive)?.id??``}function Xt(e,t,n){return{titre:``,description:``,projet:n,statut:t,assignes:[],groupe:null,priorite:`normale`,echeanceDate:``,echeanceHeure:``,etiquettes:[],motif:``,relance:``,picto:null,nature:Jt(e,n),natureTouchee:!1}}function Zt(e,t){let n=e.statut===`idee`;return{titre:e.titre,description:e.description,projet:e.projet,statut:e.statut,assignes:[...e.assignes],groupe:e.groupe,priorite:e.priorite,echeanceDate:e.echeance?.date??``,echeanceHeure:e.echeance?.heure??``,etiquettes:[...e.etiquettes],motif:e.attente?.motif??``,relance:e.attente?.relance_le??``,picto:e.picto,nature:n?Jt(t,e.projet):e.nature,natureTouchee:!n}}function Qt(e,t){return e.natureTouchee?e.nature:Jt(t,e.projet)}function $t(e,t,n){return{...e,projet:t,nature:e.natureTouchee?e.nature:Jt(n,t)}}function en(e,t){return{...e,nature:t,natureTouchee:!0}}function tn(e){return e.echeanceDate?{date:e.echeanceDate,heure:e.echeanceHeure||null}:null}function nn(e){return{motif:e.motif.trim(),relance_le:e.relance||null}}var rn=(e,t)=>JSON.stringify(e)===JSON.stringify(t);function an(e,t,n={}){let r={},i=t.titre.trim();return i!==e.titre&&(r.titre=i),t.description!==e.description&&(r.description=t.description),t.projet!==e.projet&&(r.projet=t.projet),t.statut!==e.statut&&(r.statut=t.statut),rn(t.assignes,e.assignes)||(r.assignes=t.assignes),t.groupe!==e.groupe&&(r.groupe=t.groupe),t.priorite!==e.priorite&&(r.priorite=t.priorite),rn(tn(t),e.echeance)||(r.echeance=tn(t)),rn(t.etiquettes,e.etiquettes)||(r.etiquettes=t.etiquettes),t.statut===`en_attente`&&!rn(nn(t),e.attente)&&(r.attente=nn(t)),t.picto!==e.picto&&(r.picto=t.picto),!n.sansNature&&t.natureTouchee&&(t.nature!==e.nature||e.statut===`idee`&&t.statut!==`idee`)&&(r.nature=t.nature),r}function on(e,t){return Object.keys(e).some(n=>JSON.stringify(e[n])!==JSON.stringify(t[n]))}function sn(e){let t={titre:e.titre.trim(),projet:e.projet,statut:e.statut};return e.description&&(t.description=e.description),e.assignes.length&&(t.assignes=e.assignes),e.groupe&&(t.groupe=e.groupe),e.priorite!==`normale`&&(t.priorite=e.priorite),e.echeanceDate&&(t.echeance=tn(e)),e.etiquettes.length&&(t.etiquettes=e.etiquettes),e.statut===`en_attente`&&(t.attente=nn(e)),e.picto&&(t.picto=e.picto),e.natureTouchee&&(t.nature=e.nature),t}function cn(e,t=null){let n=O.fiche.erreurs,r={},i=e.titre.trim();return i?i.length>200&&(r.titre=n.tropLong(200)):r.titre=n.titreVide,e.statut===`en_attente`&&(e.motif.trim()?e.motif.trim().length>200&&(r.motif=n.tropLong(200)):r.motif=n.motifVide),e.echeanceHeure&&!e.echeanceDate&&(r.heure=n.heureSansDate),e.picto!==null&&e.picto!==t&&!Wt(e.picto)&&(r.picto=n.picto),e.etiquettes.length>20?r.etiquettes=n.tropEtiquettes(20):e.etiquettes.some(e=>e.length>50)&&(r.etiquettes=n.etiquetteLongue(50)),e.description.length>1e4&&(r.description=n.tropLong(qt)),e.projet||(r.projet=n.projetVide),r}function ln(e){let t=cn(e),n={};for(let e of[`titre`,`projet`,`picto`])t[e]&&(n[e]=t[e]);return n}var un={titre:`titre`,description:`description`,projet:`projet`,statut:`colonne`,assignes:`assignes`,groupe:`assignes`,priorite:`priorite`,echeance:`echeance`,"echeance.date":`echeance`,"echeance.heure":`heure`,etiquettes:`etiquettes`,attente:`motif`,"attente.motif":`motif`,"attente.relance_le":`relance`,picto:`picto`,nature:`nature`},dn=/* @__PURE__ */ new Set([`unauthorized`,`conflict`,`limite_en_cours`,`not_found`]);function fn(e){let t=k(e);if(t===3)return{champs:{},global:{titre:O.erreurs.connexionPerdue,texte:O.fiche.connexionPerdue}};let n=Ve(e)??O.erreurs.inattendue,r={},i=!1;if(!dn.has(String(t)))for(let t of Be(e)){let e=un[t.replace(/\[\d+\]/g,``)];e?r[e]??=n:i=!0}return{champs:r,global:!Object.keys(r).length||i?He(e,!1):null}}var pn=[`titre`,`colonne`,`motif`,`relance`,`assignes`,`projet`,`echeance`,`heure`,`priorite`,`nature`,`picto`,`description`,`etiquettes`];function mn(e){let t=/* @__PURE__ */ new Set;for(let n of e.tickets.values())for(let e of n.etiquettes)t.add(e);return[...t].sort((e,t)=>e.localeCompare(t,`fr`))}function hn(e,t){let n=[...e];for(let e of t.split(`,`)){let t=e.trim();t&&!n.includes(t)&&n.push(t)}return n}var gn=[`une_fois`,`jour`,`semaine`,`mois`],_n=[`dates_fixes`,`apres_fin`],vn=[`tour_de_role`,`ensemble`,`premier`],yn=[`jamais`,`le`,`apres`],bn=[`MO`,`TU`,`WE`,`TH`,`FR`,`SA`,`SU`],xn={jour:`DAILY`,semaine:`WEEKLY`,mois:`MONTHLY`};function Sn(e){return(z(e).getDay()+6)%7}function Cn(e,t=`une_fois`){let n=e?z(e).getDate():1;return{frequence:t,base:`dates_fixes`,intervalle:1,jours:e?[Sn(e)]:[0],jourMois:Math.min(n,28),debut:e,heure:``,mode:`tour_de_role`,membres:[],groupe:null,fin:`jamais`,finDate:``,finNombre:10}}function wn(e,t,n){if(e.frequence===`une_fois`&&t!==`une_fois`&&n){let r=[...n.assignes],i=n.groupe,a=!r.length&&i?`premier`:e.mode;return{...e,frequence:t,intervalle:1,membres:r,groupe:i??e.groupe,mode:a}}return{...e,frequence:t,intervalle:t===e.frequence?e.intervalle:1}}function Tn(e){if(e.frequence===`une_fois`)return``;let t=[`FREQ=${xn[e.frequence]}`];return e.intervalle>1&&t.push(`INTERVAL=${e.intervalle}`),e.base===`dates_fixes`&&(e.frequence===`semaine`&&e.jours.length&&t.push(`BYDAY=${[...e.jours].sort((e,t)=>e-t).map(e=>bn[e]).join(`,`)}`),e.frequence===`mois`&&t.push(`BYMONTHDAY=${e.jourMois}`)),t.join(`;`)}function En(e){let t=/* @__PURE__ */ new Map;for(let n of e.split(`;`)){let[e,r]=n.split(`=`);e&&r!==void 0&&t.set(e.trim().toUpperCase(),r.trim().toUpperCase())}let n=t.get(`FREQ`);return{frequence:n===`DAILY`?`jour`:n===`MONTHLY`?`mois`:`semaine`,intervalle:Number(t.get(`INTERVAL`)??`1`)||1,jours:(t.get(`BYDAY`)??``).split(`,`).map(e=>bn.indexOf(e)).filter(e=>e>=0).sort((e,t)=>e-t),jourMois:Number((t.get(`BYMONTHDAY`)??``).split(`,`)[0])||1}}function Dn(e){let t=En(e.regle),n=t.jours.length?t.jours:[Sn(e.debut)];return{...t,jours:n,jourMois:t.frequence===`mois`&&e.base===`dates_fixes`?t.jourMois:Math.min(z(e.debut).getDate(),28),base:e.base,debut:e.debut,heure:e.modele.heure??``,mode:e.qui.mode,membres:[...e.qui.membres],groupe:e.modele.groupe,fin:e.fin.type,finDate:e.fin.date??``,finNombre:e.fin.nombre??10}}function On(e,t){let n=En(e);return Tn({...Cn(``),...n,base:t})}function kn(e){return{mode:e.mode,membres:e.mode===`premier`?[]:[...e.membres]}}function An(e){return e.fin===`le`?{type:`le`,date:e.finDate}:e.fin===`apres`?{type:`apres`,nombre:e.finNombre}:{type:`jamais`}}var jn=An;function Mn(e){return{fin:e.fin.type,finDate:e.fin.date??``,finNombre:e.fin.nombre??10}}function Nn(e,t){return JSON.stringify(An(t))!==JSON.stringify(An(Mn(e)))}function Pn(e){let t=O.recurrence.erreurs;if(e.fin===`le`&&!e.finDate)return t.finDate;if(e.fin===`apres`&&(!Number.isInteger(e.finNombre)||e.finNombre<1||e.finNombre>999))return t.finNombre}function Fn(e,t){return t.base!==e.base||Tn(t)!==On(e.regle,e.base)||JSON.stringify(kn(t))!==JSON.stringify({mode:e.qui.mode,membres:e.qui.mode===`premier`?[]:e.qui.membres})||t.mode===`premier`&&t.groupe!==e.modele.groupe}function In(e,t){return{titre:e.titre.trim(),projet:e.projet,description:e.description,priorite:e.priorite,etiquettes:[...e.etiquettes],groupe:t.mode===`premier`?t.groupe:null,heure:t.heure||null,picto:e.picto,nature:e.natureTouchee?e.nature:null}}function Ln(e,t,n,r){let i=n.titre.trim();return{titre:i===t.titre?e.titre:i,projet:n.projet===t.projet?e.projet:n.projet,description:n.description===t.description?e.description:n.description,priorite:n.priorite===t.priorite?e.priorite:n.priorite,etiquettes:((e,t)=>JSON.stringify(e)!==JSON.stringify(t))(n.etiquettes,t.etiquettes)?[...n.etiquettes]:[...e.etiquettes],groupe:r.mode===`premier`?r.groupe:null,heure:r.heure||null,picto:n.picto===t.picto?e.picto:n.picto,nature:n.nature===t.nature?e.nature:n.nature}}function Rn(e,t){let n={regle:Tn(e),base:e.base,qui:kn(e),modele:t};return e.debut&&(n.debut=e.debut),e.fin!==`jamais`&&(n.fin=jn(e)),n}function zn(e,t,n){let r={},i=Tn(t);t.base!==e.base&&(r.base=t.base),(t.base!==e.base||i!==On(e.regle,e.base))&&(r.regle=i);let a=kn(t);JSON.stringify(a)!==JSON.stringify({mode:e.qui.mode,membres:e.qui.mode===`premier`?[]:e.qui.membres})&&(r.qui=a);let o=jn(t),s=jn({...t,fin:e.fin.type,finDate:e.fin.date??``,finNombre:e.fin.nombre??0});JSON.stringify(o)!==JSON.stringify(s)&&(r.fin=o);let c=e=>JSON.stringify([e.titre,e.projet,e.description,e.priorite,e.etiquettes,e.groupe,e.heure,e.picto,e.nature]);return c(n)!==c(e.modele)&&(r.modele=n),r}function Bn(e,t,n=3){let r={regle:Tn(e),base:e.base,qui:kn(e),nombre:n};return t?r.recurrence_id=t:e.debut&&(r.debut=e.debut),e.fin!==`jamais`&&(r.fin=jn(e)),e.heure&&(r.heure=e.heure),e.mode===`premier`&&e.groupe&&(r.groupe=e.groupe),r}function Vn(e,t=!1){let n=O.recurrence.erreurs,r={};if(e.frequence===`une_fois`)return r;(!Number.isInteger(e.intervalle)||e.intervalle<1||e.intervalle>99)&&(r.rythme=n.intervalle),e.frequence===`semaine`&&e.base===`dates_fixes`&&!e.jours.length&&(r.jours=n.jours),t&&!e.debut&&(r.debut=n.debut),e.mode===`premier`?e.groupe||(r.qui=n.groupe):e.membres.length||(r.qui=n.membres);let i=Pn(e);return i&&(r.fin=i),r}var Hn={regle:`rythme`,base:`rythme`,debut:`debut`,qui:`qui`,"qui.mode":`qui`,"qui.membres":`qui`,"modele.groupe":`qui`,groupe:`qui`,fin:`fin`,"fin.type":`fin`,"fin.date":`fin`,"fin.nombre":`fin`,"modele.heure":`heure`,heure:`heure`},Un=/* @__PURE__ */ new Set([`unauthorized`,`conflict`,`limite_en_cours`,`not_found`]);function Wn(e){let t=k(e);if(t===3)return{repeter:{},fiche:{},global:{titre:O.erreurs.connexionPerdue,texte:O.fiche.connexionPerdue}};let n=Ve(e)??O.erreurs.inattendue,r={},i={},a=!1;if(!Un.has(String(t)))for(let t of Be(e)){let e=t.replace(/\[\d+\]/g,``),o=Hn[e],s=e.startsWith(`modele.`)?un[e.slice(7)]:void 0;o?r[o]??=n:s?i[s]??=n:a=!0}return{repeter:r,fiche:i,global:!Object.keys(r).length&&!Object.keys(i).length||a?He(e,!1):null}}var Gn=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`short`,year:`numeric`}),Kn=new Intl.DateTimeFormat(`fr-FR`,{weekday:`short`,day:`numeric`,month:`short`});function qn(e){return e.length<=1?e.join(``):`${e.slice(0,-1).join(`, `)} ${O.recurrence.et} ${e[e.length-1]}`}function Jn(e,t){let n=e.membres.get(t);return n?n.archive?O.archives.mention(n.prenom):n.prenom:t}function Yn(e){let[t,n]=e.split(`:`).map(Number);return n?`${t} h ${String(n).padStart(2,`0`)}`:`${t} h`}function B(e){return Kn.format(z(e))}function Xn(e,t){let n=O.recurrence;if(e.frequence===`une_fois`)return``;let r=e.intervalle,i;if(e.base===`apres_fin`)i=n.apresFinie(r,e.frequence);else if(e.frequence===`jour`)i=n.tousLesJours(r);else if(e.frequence===`semaine`){let t=[...e.jours].sort((e,t)=>e-t).map(e=>n.leJour(n.joursLongs[e]??``));i=t.length?`${n.toutesLesSemaines(r)} ${qn(t)}`:n.toutesLesSemaines(r)}else i=`${n.tousLesMois(r)} ${n.leJourDuMois(e.jourMois)}`;let a=e.heure?n.avant(Yn(e.heure)):``,o=``;if(e.mode===`premier`)e.groupe&&(o=n.resumePremier(t.groupes.get(e.groupe)?.nom??e.groupe));else if(e.membres.length){let r=e.membres.map(e=>Jn(t,e));o=e.mode===`tour_de_role`?n.resumeTour(r.join(`, `)):n.resumeEnsemble(qn(r))}let s=``;return e.fin===`le`&&e.finDate&&(s=n.jusquau(Gn.format(z(e.finDate)))),e.fin===`apres`&&(s=n.nFois(e.finNombre)),`${i}${a}${o}${s}`}function Zn(e,t){return Xn(Dn(e),t)}function Qn(e,t){return e.assignes.length?qn(e.assignes.map(e=>Jn(t,e))):e.groupe?O.recurrence.premierQuiLaPrend:``}function $n(e,t){let n=Qn(e,t);return n?`${B(e.date)}, ${n}`:B(e.date)}function er(e,t,n){let r=[...e],i=r.indexOf(t),a=i+n;return i<0||a<0||a>=r.length||([r[i],r[a]]=[r[a],r[i]]),r}function tr(e,t){return e.includes(t)?e.filter(e=>e!==t):[...e,t]}function nr(e,t){for(let n of t.tickets.values())if(n.recurrence_id===e.id&&n.occurrence===e.derniere_occurrence&&n.statut!==`fait`)return n}var V={idee:`#7650c4`,a_faire:`#56636f`,en_cours:`#b56f00`,en_attente:`#c0375b`,fait:`#21804a`},rr=/^#[0-9a-fA-F]{6}$/;function H(e){return e&&rr.test(e)?e:`#8d99a6`}var ir=o`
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
`;function ar(e){if(e&&!e.open){if(typeof e.showModal==`function`)try{e.showModal();return}catch{}e.setAttribute(`open`,``)}}function U(e){return e.target instanceof HTMLDialogElement}var or=[{id:`renard`,libelle:`Renard`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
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
`}],sr=new Map(or.map(e=>[e.id,e])),cr=/* @__PURE__ */ new Map;function lr(e){return e?sr.get(e):void 0}function ur(e){let t=lr(e);if(!t)return null;let n=cr.get(t.id);return n||(n=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(t.svg.trim())}`,cr.set(t.id,n)),n}P(`kf-icone`,class extends F{static properties={icone:{type:String},repli:{type:String}};constructor(){super(),this.icone=``,this.repli=``}render(){return this.icone&&customElements.get(`ha-icon`)?x`<ha-icon .icon=${this.icone}></ha-icon>`:this.repli?x`<span aria-hidden="true">${this.repli}</span>`:C}});var dr=/^(?:https:\/\/|\/local\/|\/api\/image\/)[^\s"'<>\\()]+$/;function fr(e){return e.trim().split(/\s+/).filter(Boolean).slice(0,2).map(e=>[...e][0]?.toUpperCase()??``).join(``)}P(`kf-avatar`,class extends F{static properties={membre:{attribute:!1},taille:{type:Number},pointille:{type:Boolean},texte:{type:String}};constructor(){super(),this.membre=null,this.taille=28,this.pointille=!1,this.texte=``}render(){let e=this.membre,t=`${this.taille}px`,n=`${Math.max(10,Math.round(this.taille*.38))}px`;if(!e)return x`<span
        class="avatar ${this.pointille?`pointille`:``}"
        style=${I({width:t,height:t,fontSize:n})}
        aria-hidden="true"
        >${this.texte}</span
      >`;let r=H(e.couleur),i=I({width:t,height:t,fontSize:n,background:`color-mix(in srgb, ${r} 22%, var(--kf-surface))`,boxShadow:`0 0 0 1.5px ${r}`,color:`var(--kf-texte)`}),a=e.avatar??``,o=ur(e.avatar_kawaii),s;return s=o?x`<img class="kawaii-img" src=${o} alt="" />`:dr.test(a)&&!a.split(/[?#]/)[0].split(`/`).includes(`..`)?x`<img src=${a} alt="" loading="lazy" />`:a.startsWith(`mdi:`)?x`<kf-icone .icone=${a} .repli=${fr(e.prenom)}></kf-icone>`:fr(e.prenom),x`<span class="avatar" style=${i} title=${e.prenom} aria-hidden="true"
      >${s}</span
    >`}});var pr=/[.,;:!?]+$/,mr=[{re:/`([^`\n]+)`/,creer:e=>({t:`code`,v:e[1]})},{re:/\[([^\]\n]+)\]\((https:\/\/[^\s)<>"']+)\)/,creer:e=>({t:`lien`,href:e[2],enfants:W(e[1])})},{re:/\*\*([^*\n]+?)\*\*/,creer:e=>({t:`gras`,enfants:W(e[1])})},{re:/\*([^*\n]+)\*/,creer:e=>({t:`italique`,enfants:W(e[1])})},{re:/(?<![\p{L}\p{N}_])_([^_\n]+)_(?![\p{L}\p{N}_])/u,creer:e=>({t:`italique`,enfants:W(e[1])})},{re:/https:\/\/[^\s<>"'()]+/,creer:e=>({t:`lien`,href:e[0],enfants:[{t:`texte`,v:e[0]}]})}];function hr(e){return e?[{t:`texte`,v:e}]:[]}function W(e){let t=null;for(let n of mr){let r=n.re.exec(e);if(!r)continue;let i=r[0].length,a=n.creer(r);if(a.t===`lien`&&a.enfants.length===1&&a.enfants[0].t===`texte`&&a.href===r[0]){let e=r[0].replace(pr,``);i=e.length,a={t:`lien`,href:e,enfants:[{t:`texte`,v:e}]}}(!t||r.index<t.index)&&(t={index:r.index,fin:r.index+i,noeud:a})}return t?[...hr(e.slice(0,t.index)),t.noeud,...W(e.slice(t.fin))]:hr(e)}var gr=/^(#{1,3})\s+(.*)$/,_r=/^\s*[-*]\s+(.*)$/,vr=/^\s*\d{1,3}[.)]\s+(.*)$/,yr=/^\[([ xX])\]\s+(.*)$/;function br(e){let t=[],n=[],r=null,i=()=>{if(!n.length)return;let e=[];n.forEach((t,n)=>{n>0&&e.push({t:`saut`}),e.push(...W(t))}),t.push({t:`paragraphe`,enfants:e}),n=[]},a=()=>{r&&t.push({t:`liste`,...r}),r=null};for(let o of e.replace(/\r\n?/g,`
`).split(`
`)){let e=o.trimEnd();if(!e.trim()){i(),a();continue}let s=gr.exec(e);if(s){i(),a(),t.push({t:`titre`,niveau:s[1].length,enfants:W(s[2])});continue}let c=_r.exec(e),l=c?null:vr.exec(e);if(c||l){i();let e=!!l;r&&r.ordonnee!==e&&a(),r||={ordonnee:e,elements:[]};let t=(c??l)?.[1]??``,n=e?null:yr.exec(t);r.elements.push(n?{coche:n[1]!==` `,enfants:W(n[2])}:{coche:null,enfants:W(t)})}else a(),n.push(e)}return i(),a(),t}function G(e){return x`${e.map(e=>{switch(e.t){case`texte`:return e.v;case`saut`:return x`<br />`;case`gras`:return x`<strong>${G(e.enfants)}</strong>`;case`italique`:return x`<em>${G(e.enfants)}</em>`;case`code`:return x`<code>${e.v}</code>`;case`lien`:return x`<a href=${e.href} target="_blank" rel="noopener noreferrer">${G(e.enfants)}</a>`}})}`}function xr(e){switch(e.t){case`paragraphe`:return x`<p>${G(e.enfants)}</p>`;case`titre`:return x`<p class="md-titre md-titre-${e.niveau}"><strong>${G(e.enfants)}</strong></p>`;case`liste`:{let t=e.elements.map(e=>x`<li class=${e.coche===null?``:`case`}>
          ${e.coche===null?C:x`<span class="md-case" role="img" aria-label=${e.coche?`fait`:`à faire`}
                >${e.coche?`☑`:`☐`}</span
              >`}${G(e.enfants)}
        </li>`);return e.ordonnee?x`<ol>${t}</ol>`:x`<ul>${t}</ul>`}}}P(`kf-markdown`,class extends F{static properties={texte:{type:String}};constructor(){super(),this.texte=``}render(){return x`<div class="markdown">${br(this.texte??``).map(xr)}</div>`}});var K=Ge(class extends Ke{constructor(e){if(super(e),e.type!==j.PROPERTY&&e.type!==j.ATTRIBUTE&&e.type!==j.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!Ye(e))throw Error("`live` bindings can only contain a single expression")}render(e){return e}update(e,[t]){if(t===S||t===C)return t;let n=e.element,r=e.name;if(e.type===j.PROPERTY){if(t===n[r])return S}else if(e.type===j.BOOLEAN_ATTRIBUTE){if(!!t===n.hasAttribute(r))return S}else if(e.type===j.ATTRIBUTE&&n.getAttribute(r)===t+``)return S;return $e(e),t}}),q=x`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;P(`kf-repeter`,class extends F{static properties={ctx:{attribute:!1},brouillon:{attribute:!1},situation:{type:String},erreurs:{attribute:!1},desactive:{type:String},recurrenceId:{type:String},proposerRecalcul:{type:Boolean},recalculer:{type:Boolean},_apercu:{state:!0},_calcul:{state:!0},_erreursApercu:{state:!0}};apercu=()=>Promise.reject(/* @__PURE__ */ Error(`aperçu indisponible`));surChanger=()=>void 0;surRecalculer=()=>void 0;_numero=0;_minuterie=null;constructor(){super(),this.situation=`creation`,this.erreurs={},this.desactive=null,this.recurrenceId=null,this.proposerRecalcul=!1,this.recalculer=!1,this._apercu=null,this._calcul=!1,this._erreursApercu={}}disconnectedCallback(){super.disconnectedCallback(),this._annuler(),this._numero+=1}updated(e){e.has(`brouillon`)&&this._planifier()}_annuler(){this._minuterie!==null&&clearTimeout(this._minuterie),this._minuterie=null}_planifier(){this._annuler();let e=this.brouillon;!e||e.frequence===`une_fois`?(this._numero+=1,this._apercu=null,this._calcul=!1):Object.keys(this._locales()).length?(this._numero+=1,this._apercu=null,this._calcul=!1,this._erreursApercu={}):this._minuterie=setTimeout(()=>{this._minuterie=null,this._lire()},300)}async _lire(){let e=++this._numero;this._calcul=!0;try{let t=await this.apercu(Bn(this.brouillon,this.recurrenceId));if(e!==this._numero||!this.isConnected)return;this._apercu=t,this._erreursApercu={}}catch(t){if(e!==this._numero||!this.isConnected)return;this._apercu=null;let{repeter:n}=Wn(t);this._erreursApercu=Object.keys(n).length?n:{rythme:O.erreurs.inattendue}}finally{e===this._numero&&(this._calcul=!1)}}_locales(){return Vn(this.brouillon,this.situation!==`edition`)}_maj(e){let t={...this.brouillon,...e};this.brouillon=t,this.surChanger(t)}_erreur(e){let t=this.erreurs[e]??this._erreursApercu[e];return t?x`<span class="erreur-champ" id="kf-repeter-erreur-${e}">${t}</span>`:C}_invalide(e){let t=this.erreurs[e]??this._erreursApercu[e];return{invalide:t?`true`:`false`,decrit:t?`kf-repeter-erreur-${e}`:void 0}}_segment(e,t,n,r,i,a,o={}){let s=o.partie?this._invalide(o.partie):{invalide:`false`,decrit:void 0};return x`<div class="champ-fiche">
      <span id=${e} class="etiquette-champ">${t}</span>
      <div
        class="segment-fiche ${o.classe??``}"
        role="radiogroup"
        aria-labelledby=${e}
        aria-invalid=${s.invalide}
        aria-describedby=${s.decrit??C}
      >
        ${n.map((e,t)=>x`<button
            type="button"
            role="radio"
            data-valeur=${e}
            data-champ=${t===0&&o.partie?`repeter-${o.partie}`:C}
            aria-checked=${e===r?`true`:`false`}
            ?disabled=${o.desactive?.(e)??!1}
            @click=${()=>a(e)}
          >
            ${i(e)}
          </button>`)}
      </div>
    </div>`}_frequences(){let e=O.recurrence,t=this.brouillon;return x`${this._segment(`kf-fiche-lbl-repeter`,x`${q} ${O.fiche.repeter}`,gn,t.frequence,t=>e.frequences[t],e=>this._maj({frequence:e,intervalle:e===this.brouillon.frequence?this.brouillon.intervalle:1}),{classe:`frequences`,desactive:e=>this.desactive!==null||this.situation===`edition`&&e===`une_fois`})}
      ${this.desactive?x`<span class="aide">${this.desactive}</span>`:C}`}_bases(){let e=O.recurrence,t=this.brouillon;return x`<div class="champ-fiche">
      <span id="kf-repeter-lbl-base" class="etiquette-champ">${e.elleRevient}</span>
      <div class="choix-bases" role="radiogroup" aria-labelledby="kf-repeter-lbl-base">
        ${_n.map(n=>x`<button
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
    </div>`}_intervalle(){let e=O.recurrence,t=this.brouillon;if(t.frequence===`une_fois`)return x``;let n=t.frequence,r=this._invalide(`rythme`);return x`<div class="champ-fiche">
      <div class="ligne-intervalle" role="group" aria-label=${e.intervalle} aria-invalid=${r.invalide}
        aria-describedby=${r.decrit??C}>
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
    </div>`}_jours(){let e=O.recurrence,t=this.brouillon,n=this._invalide(`jours`);return x`<div class="champ-fiche">
      <span id="kf-repeter-lbl-jours" class="etiquette-champ">${e.jours}</span>
      <div
        class="jours-semaine"
        role="group"
        aria-labelledby="kf-repeter-lbl-jours"
        aria-invalid=${n.invalide}
        aria-describedby=${n.decrit??C}
      >
        ${e.joursCourts.map((n,r)=>{let i=t.jours.includes(r);return x`<button
            type="button"
            class="jour"
            data-jour=${r}
            data-champ=${r===0?`repeter-jours`:C}
            aria-pressed=${i?`true`:`false`}
            aria-label=${e.joursLongs[r]??n}
            @click=${()=>{let e=this.brouillon.jours;this._maj({jours:e.includes(r)?e.filter(e=>e!==r):[...e,r].sort((e,t)=>e-t)})}}
          >
            ${n}
          </button>`})}
      </div>
      ${this._erreur(`jours`)}
    </div>`}_jourDuMois(){let e=O.recurrence,t=this.brouillon,n=[...Array.from({length:28},(e,t)=>t+1),-1];return n.includes(t.jourMois)||n.splice(28,0,t.jourMois),x`<div class="champ-fiche">
      <label for="kf-repeter-jour-mois" class="etiquette-champ">${e.jourDuMois}</label>
      <div class="ligne-intervalle">
        <span>${e.le}</span>
        <select
          id="kf-repeter-jour-mois"
          class="champ court"
          .value=${K(String(t.jourMois))}
          @change=${e=>this._maj({jourMois:Number(e.target.value)})}
        >
          ${n.map(n=>x`<option value=${String(n)} ?selected=${n===t.jourMois}>
              ${n===-1?e.dernierJour:String(n)}
            </option>`)}
        </select>
        <span>${e.duMois}</span>
      </div>
    </div>`}_debutEtHeure(){let e=O.recurrence,t=this.brouillon,n=this._invalide(`debut`),r=this._invalide(`heure`);return x`<div class="rang-fiche deux-egaux">
      ${this.situation===`edition`?C:x`<div class="champ-fiche">
            <label for="kf-repeter-debut">${e.commenceLe}</label>
            <input
              id="kf-repeter-debut"
              data-champ="repeter-debut"
              class="champ"
              type="date"
              aria-invalid=${n.invalide}
              aria-describedby=${n.decrit??C}
              .value=${K(t.debut)}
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
          aria-describedby=${r.decrit??C}
          .value=${K(t.heure)}
          @input=${e=>this._maj({heure:e.target.value})}
        />
        ${this._erreur(`heure`)}
      </div>
    </div>`}_qui(){let e=O.recurrence,t=this.brouillon,{etat:n}=this.ctx,r=this._invalide(`qui`),i=[...n.membres.values()].filter(e=>!e.archive||t.membres.includes(e.id)),a=[...n.groupes.values()].filter(e=>!e.archive||t.groupe===e.id);return x`${this._segment(`kf-repeter-lbl-qui`,e.qui,vn,t.mode,t=>e.modes[t],e=>this._maj({mode:e}),{classe:`modes-qui`,partie:`qui`})}
      ${t.mode===`premier`?x`<div
            class="groupe-puces"
            role="group"
            aria-label=${e.groupe}
            aria-invalid=${r.invalide}
            aria-describedby=${r.decrit??C}
          >
            ${a.map(e=>x`<button
                type="button"
                class="puce"
                data-groupe=${e.id}
                aria-pressed=${t.groupe===e.id?`true`:`false`}
                @click=${()=>this._maj({groupe:this.brouillon.groupe===e.id?null:e.id})}
              >
                ${e.archive?O.archives.mention(e.nom):e.nom}
              </button>`)}
          </div>`:x`<div
              class="groupe-puces"
              role="group"
              aria-label=${e.membres}
              aria-invalid=${r.invalide}
              aria-describedby=${r.decrit??C}
            >
              ${i.map(e=>x`<button
                  type="button"
                  class="puce membre"
                  data-membre=${e.id}
                  aria-pressed=${t.membres.includes(e.id)?`true`:`false`}
                  @click=${()=>this._maj({membres:tr(this.brouillon.membres,e.id)})}
                >
                  <kf-avatar .membre=${e} .taille=${24}></kf-avatar>${e.archive?O.archives.mention(e.prenom):e.prenom}
                </button>`)}
            </div>
            ${t.mode===`tour_de_role`&&t.membres.length>1?this._ordre():C}`}
      ${this._erreur(`qui`)}`}_ordre(){let e=O.recurrence,t=this.brouillon,{etat:n}=this.ctx;return x`<div class="ordre">
      <span class="aide" id="kf-repeter-lbl-ordre">${e.ordre}</span>
      <ol class="ordre-rotation" aria-labelledby="kf-repeter-lbl-ordre">
      ${t.membres.map((r,i)=>{let a=n.membres.get(r),o=a?.prenom??r;return x`<li class="rang-rotation" data-membre=${r}>
          <button
            type="button"
            class="bouton-rond petit"
            aria-label=${e.reculer(o)}
            ?disabled=${i===0}
            @click=${()=>this._maj({membres:er(this.brouillon.membres,r,-1)})}
          >
            ‹
          </button>
          <span class="qui"><kf-avatar .membre=${a} .taille=${22}></kf-avatar>${i+1}. ${o}</span>
          <button
            type="button"
            class="bouton-rond petit"
            aria-label=${e.avancer(o)}
            ?disabled=${i===t.membres.length-1}
            @click=${()=>this._maj({membres:er(this.brouillon.membres,r,1)})}
          >
            ›
          </button>
        </li>`})}
      </ol>
    </div>`}_fin(){let e=O.recurrence,t=this.brouillon,n=this._invalide(`fin`);return x`${this._segment(`kf-repeter-lbl-fin`,e.sarrete,yn,t.fin,t=>e.fins[t],e=>this._maj({fin:e}),{classe:`fins`,partie:`fin`})}
      ${t.fin===`le`?x`<input
            class="champ court"
            type="date"
            data-champ="repeter-fin"
            aria-label=${e.dateFin}
            min=${t.debut||C}
            aria-invalid=${n.invalide}
            aria-describedby=${n.decrit??C}
            .value=${K(t.finDate)}
            @input=${e=>this._maj({finDate:e.target.value})}
          />`:C}
      ${t.fin===`apres`?x`<div class="ligne-intervalle">
            <input
              class="champ court"
              type="number"
              data-champ="repeter-fin"
              min="1"
              max=${999}
              aria-label=${e.nombreFois}
              aria-invalid=${n.invalide}
              aria-describedby=${n.decrit??C}
              .value=${K(String(t.finNombre))}
              @input=${e=>this._maj({finNombre:Number(e.target.value)})}
            />
            <span>${e.fois}</span>
          </div>`:C}
      ${this._erreur(`fin`)}`}_resume(){let e=O.recurrence,t=this.brouillon,{etat:n}=this.ctx,r=this._locales(),i=Object.values(r)[0],a=this._apercu,o=t.base===`apres_fin`&&a?.prochaines.length?this.situation===`edition`?a.prochaines[0]:a.prochaines[1]:void 0;return x`<div class="resume-repeter" aria-live="polite" aria-label=${e.resume}>
      <p class="resume-en-clair">${Xn(t,n)}</p>
      ${i?x`<p class="erreur-champ">${i}</p>`:x`<ul class="prochaines ${this._calcul?`calcul`:``}" aria-busy=${this._calcul?`true`:`false`}>
            ${(a?.prochaines??[]).map(e=>{let t=Qn(e,n),r=e.assignes.length===1?n.membres.get(e.assignes[0]):void 0;return x`<li class="puce-date" data-date=${e.date}>
                ${r?x`<kf-avatar .membre=${r} .taille=${22}></kf-avatar>`:C}
                <span>${B(e.date)}${t?` · ${t}`:``}</span>
              </li>`})}
            ${a&&!a.prochaines.length?x`<li class="aide">${e.plusAucune}</li>`:C}
          </ul>`}
      ${t.base===`dates_fixes`?x`<p class="aide ligne-regle">${e.ligneDatesFixes}</p>`:o?x`<p class="aide ligne-regle exemple-apres-fin">${e.exempleApresFin(B(o.date))}</p>`:C}
    </div>`}render(){let e=this.brouillon;if(!e)return C;let t=O.recurrence,n=e.frequence!==`une_fois`;return x`<div class="repeter ${n?`ouvert`:``}">
      ${this._frequences()}
      ${n?x`<div class="section-repeter">
            ${this._bases()} ${this._intervalle()}
            ${e.frequence===`semaine`&&e.base===`dates_fixes`?this._jours():C}
            ${e.frequence===`mois`&&e.base===`dates_fixes`?this._jourDuMois():C}
            ${this._debutEtHeure()} ${this._qui()} ${this._fin()} ${this._resume()}
            ${this.situation===`edition`&&this.proposerRecalcul?x`<label class="case-recalcul">
                  <input
                    type="checkbox"
                    name="recalculer"
                    .checked=${K(this.recalculer)}
                    @change=${e=>this.surRecalculer(e.target.checked)}
                  />
                  <span><strong>${t.recalculer}</strong> <span class="aide">${t.recalculerAide}</span></span>
                </label>`:C}
            ${this.situation===`edition`?x`<p class="aide mention-partages">${t.mentionPartages}</p>`:C}
          </div>`:C}
    </div>`}}),P(`kf-apercu`,class extends F{static properties={ctx:{attribute:!1},ticket:{attribute:!1},_regle:{state:!0}};surFermer=()=>void 0;lireRegle=null;constructor(){super(),this._regle=null}firstUpdated(){ar(this.querySelector(`dialog`)),this.querySelector(`button.fermer`)?.focus(),this._lireRegle()}async _lireRegle(){let e=this.ticket.recurrence_id;if(e&&this.lireRegle&&this.ctx.etat.recurrences.has(e))try{let t=await this.lireRegle(e);this.isConnected&&(this._regle=t)}catch{}}_ligneRecurrence(){let e=this.ticket,t=e.recurrence_id?this.ctx.etat.recurrences.get(e.recurrence_id):void 0;if(!t)return C;let n=O.recurrence,r=[n.ticketRecurrent];e.occurrence&&r.push(n.carteNumeroCourt(e.occurrence));let i=this._regle,a=i?.carte_ouverte===e.id;if(!t.active)r.push(t.terminee_le?n.terminee:n.arretee);else if(a&&i?.prochaines[0]){let e=i.prochaines[0];r.push(n.prochaine(B(e.date),Qn(e,this.ctx.etat)))}else a&&i?.terminee&&r.push(n.derniereFois);return x`<p class="ligne-recurrence">${q}<span>${r.join(` · `)}</span></p>`}_fermer=e=>{e?.preventDefault(),this.surFermer()};_actions(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket;if(!n)return C;let a=r.has(i.id),o=vt(t,i,e,L),s=t.ecranPartage,c=[];return mt(t,i,e)&&c.push(x`<button
        type="button"
        class="bouton primaire"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`prendre`,ticketId:i.id})}
      >
        ${s?O.actions.prendreEcran:O.actions.prendre}
      </button>`),ht(t,i)&&c.push(x`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`rendre`,ticketId:i.id})}
      >
        ${s?O.actions.rendreEcran:O.actions.rendre}
      </button>`),gt(t,i)&&c.push(x`<button
        type="button"
        class="bouton succes"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id})}
      >
        ${O.actions.valider}
      </button>`),_t(t,i)&&c.push(x`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
      >
        ${O.actions.ecarter}
      </button>`),x`${o.length?x`<div role="group" aria-label=${O.actions.deplacerVers} class="deplacer-vers">
            <span class="etiquette-filtre">${O.actions.deplacerVers}</span>
            <div class="groupe-puces">
              ${o.map(e=>x`<button
                  type="button"
                  class="puce"
                  data-statut=${e}
                  ?disabled=${a}
                  @click=${()=>this.ctx.action({type:`deplacer`,ticketId:i.id,statut:e})}
                >
                  <span class="pastille" style=${I({background:V[e]})}></span>${O.colonnes[e]}
                </button>`)}
            </div>
          </div>`:C}
      ${c.length?x`<div class="boutons" style="justify-content:flex-start">${c}</div>`:C}`}render(){let{etat:e,maintenant:t}=this.ctx,n=this.ticket,r=e.projets.get(n.projet),i=n.groupe?e.groupes.get(n.groupe):void 0,a=n.cree_par?e.membres.get(n.cree_par):void 0,o=kt(n,t),s=Gt(n.picto),c=this.ctx.acteur.profil===`parent`;return x`<dialog
      class=${this.ctx.etroit?`plein-ecran`:``}
      aria-labelledby="kf-titre-apercu"
      @cancel=${this._fermer}
      @click=${e=>U(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-apercu">
          ${s===`emoji`?x`<span class="picto" aria-hidden="true">${n.picto}</span>`:s===`mdi`&&n.picto?x`<kf-icone class="picto" .icone=${n.picto} .repli=${n.picto.slice(4)}></kf-icone>`:C}${n.titre}
        </h2>
        <dl class="champs-apercu">
          <dt>${O.apercu.projet}</dt>
          <dd>
            <span class="pastille" style=${I({background:H(r?.couleur)})}></span>
            ${r?.nom??O.carte.projetInconnu}
          </dd>
          <dt>${O.apercu.statut}</dt>
          <dd>
            <span class="pastille" style=${I({background:V[n.statut]})}></span>
            ${O.colonnes[n.statut]}
          </dd>
          <dt>${n.assignes.length||!i?O.apercu.assignes:O.apercu.groupe}</dt>
          <dd class="assignes">
            ${n.assignes.length?n.assignes.map(t=>{let n=e.membres.get(t);return x`<span class="qui" style="font-size:14px"
                    ><kf-avatar .membre=${n} .taille=${24}></kf-avatar>${n?.prenom??`?`}</span
                  >`}):n.groupe?O.apercu.groupeAPrendre(i?.nom??n.groupe):O.apercu.personne}
          </dd>
          <dt>${O.fiche.nature}</dt>
          <dd class="nature-apercu">
            ${n.nature===`coup_de_main`?O.natures.coupDeMainEtoile:O.natures.obligatoire}
            ${c?C:x`<span class="mention">· ${O.natures.choisiParUnParent}</span>`}
          </dd>
          <dt>${O.apercu.priorite}</dt>
          <dd>
            ${O.apercu.priorites[n.priorite]}
            ${n.priorite===`haute`?x`<span class="prioritaire">${O.carte.prioritaire}</span>`:C}
          </dd>
          ${n.echeance?x`<dt>${O.apercu.echeance}</dt>
                <dd class=${o?`echeance en-retard`:``}>
                  ${Lt(n.echeance,t)}
                  ${o?x`· ${O.carte.enRetard}`:C}
                </dd>`:C}
          ${n.attente?x`<dt>${O.apercu.attente}</dt>
                <dd>${n.attente.motif}</dd>
                ${n.attente.relance_le?x`<dt>${O.apercu.relance}</dt>
                      <dd class=${Rt(n,t)?`relance-echue`:``}>
                        ${Nt(n.attente.relance_le)}
                        ${Rt(n,t)?x`· ${O.apercu.aRelancer}`:C}
                      </dd>`:C}`:C}
          ${n.etiquettes.length?x`<dt>${O.apercu.etiquettes}</dt>
                <dd>${n.etiquettes.map(e=>x`<span class="groupe-a-prendre">${e}</span>`)}</dd>`:C}
        </dl>
        ${this._ligneRecurrence()}
        ${n.description?x`<div>
              <span class="etiquette-filtre">${O.apercu.description}</span>
              <div class="description"><kf-markdown .texte=${n.description}></kf-markdown></div>
            </div>`:C}
        <div class="historique">
          ${a?n.statut===`idee`?x`${O.carte.proposeePar(a.prenom)} · `:x`${O.apercu.creePar(a.prenom)} · `:n.cree_par_systeme?x`<span class="cree-par-automatisation"
                    >${n.recurrence_id?O.recurrence.creeeParLaRepetition:O.apercu.creeParAutomatisation}</span
                  >
                  · `:C}
          ${O.apercu.creeLe(Ft(n.cree_le))} ·
          ${O.apercu.majLe(Ft(n.maj_le))}
          ${n.statut===`fait`&&n.fait_le?x` · ${O.apercu.faitLe(Ft(n.fait_le))}`:C}
        </div>
        ${this._actions()}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${O.actions.fermer}</button>
        </div>
      </div>
    </dialog>`}});function Sr(e){return new Map(e.map(e=>[e.id,e]))}function Cr(e){return{protocole:e.protocole,moi:e.moi,reglages:e.reglages,membres:Sr(e.membres),groupes:Sr(e.groupes),projets:Sr(e.projets),tickets:Sr(e.tickets),recurrences:Sr(e.recurrences??[]),pierresTombales:/* @__PURE__ */ new Map}}function wr(e,t){let n=e.tickets.get(t.id);if(t.archive_le)return n&&n.version>t.version?e:Tr(e,t.id,t.version);if(n&&n.version>=t.version)return e;let r=e.pierresTombales.get(t.id);if(r!==void 0&&r>=t.version)return e;let i=new Map(e.tickets);return i.set(t.id,t),{...e,tickets:i}}function Tr(e,t,n){let r=new Map(e.tickets);r.delete(t);let i=new Map(e.pierresTombales);return i.set(t,Math.max(n,i.get(t)??0)),{...e,tickets:r,pierresTombales:i}}function Er(e,t,n){let r=new Map(e);return n===null?r.delete(t):r.set(t,n),r}function Dr(e,t){switch(t.collection){case`ticket`:{if(t.action===`supprime`)return t.id?Tr(e,t.id,1/0):e;let n=t.objet;return n?t.action===`archive`?Tr(e,n.id,n.version):wr(e,n):e}case`membre`:case`groupe`:case`projet`:{let n=t.id??t.objet?.id;if(!n)return e;let r=t.action===`supprime`?null:t.objet;return t.collection===`membre`?{...e,membres:Er(e.membres,n,r)}:t.collection===`groupe`?{...e,groupes:Er(e.groupes,n,r)}:{...e,projets:Er(e.projets,n,r)}}case`reglages`:return t.objet?{...e,reglages:t.objet}:e;case`recurrence`:return Or(e,t);default:return e}}function Or(e,t){let n=t.objet,r=t.id??n?.id;if(!r)return e;if(t.action===`supprime`||!n)return e.recurrences.has(r)?{...e,recurrences:Er(e.recurrences,r,null)}:e;let i=e.recurrences.get(r);return i&&i.version>=n.version?e:{...e,recurrences:Er(e.recurrences,r,n)}}function kr(e,t){return t.reduce(Dr,e)}function Ar(e,t){return{...e,moi:t}}function jr(e,t){return e.ordre===t.ordre?e.cree_le===t.cree_le?e.id<t.id?-1:+(e.id>t.id):e.cree_le<t.cree_le?-1:1:e.ordre-t.ordre}function J(e){return[...e].sort(jr)}function Mr(){return{type:`globale`,projets:null,membres:null,groupe:null,regroupement:`aucun`,recherche:``}}function Nr(e){return{type:`projet`,projets:e?[e]:null,membres:null,groupe:null,regroupement:`personne`,recherche:``}}function Pr(e){return{type:`personne`,projets:null,membres:[e],groupe:null,regroupement:`personne`,recherche:``}}function Fr(e){return{type:`personne`,projets:null,membres:null,groupe:e,regroupement:`personne`,recherche:``}}function Ir(e,t){return e.type===`personne`&&e.groupe===null&&t.membreId!==null&&e.membres?.length===1&&e.membres[0]===t.membreId}function Lr(e){return e.groupes.get(`enfants`)??[...e.groupes.values()].find(e=>e.regle_auto===`enfant`)??null}function Rr(e,t){return e.profil===`ecran`?{vue:Fr(Lr(t)?.id??null),bandeau:null}:(e.profil===`parent`||e.profil===`enfant`)&&e.membre_id?{vue:Pr(e.membre_id),bandeau:null}:e.profil===`parent`?{vue:Mr(),bandeau:`sans_membre`}:{vue:Mr(),bandeau:`lecture`}}function zr(e,t){let{archiver_fait:n,archiver_fait_apres_jours:r}=e.reglages;return[...e.tickets.values()].filter(e=>!zt(e,t,n,r))}function Br(e){return e.normalize(`NFD`).replace(/[̀-ͯ]/g,``).toLowerCase().trim()}function Vr(e,t,n){return!!(e.assignes.some(e=>t.has(e))||e.assignes.length===0&&(e.groupe&&n.groupes.get(e.groupe)?.membres.some(e=>t.has(e))||e.statut===`idee`&&e.cree_par&&t.has(e.cree_par)))}function Y(e,t){return e.groupe?[...t.groupes.get(e.groupe)?.membres??[]]:e.membres}function Hr(e,t,n){let r=zr(e,n);if(t.projets){let e=new Set(t.projets);r=r.filter(t=>e.has(t.projet))}let i=Y(t,e);if(i){let n=new Set(i);r=r.filter(r=>Vr(r,n,e)||t.groupe!==null&&r.groupe===t.groupe)}let a=t.type===`globale`?Br(t.recherche):``;return a&&(r=r.filter(e=>Br([e.titre,...e.etiquettes].join(` `)).includes(a))),r}function Ur(e){let t=Object.fromEntries(L.map(e=>[e,[]]));for(let n of J(e))t[n.statut].push(n);return t}function Wr(e,t){let n=[],r=/* @__PURE__ */ new Set;for(let i of t.projets.values()){let t=e.filter(e=>e.projet===i.id);t.forEach(e=>r.add(e.id)),t.length!==0&&n.push({cle:`projet:${i.id}`,type:`projet`,titre:i.nom,projet:i,archive:i.archive,tickets:J(t)})}let i=e.filter(e=>!r.has(e.id));return i.length&&n.push({cle:`projet:?`,type:`sans`,titre:O.carte.projetInconnu,tickets:J(i)}),n}function Gr(e,t){return e.filter(e=>e.assignes.includes(t)||e.statut===`idee`&&e.assignes.length===0&&e.cree_par===t)}function Kr(e,t,n){let r=n.membres?new Set(n.membres):null,i=[],a=/* @__PURE__ */ new Set;for(let o of t.membres.values()){if(r&&!r.has(o.id))continue;let t=Gr(e,o.id);t.forEach(e=>a.add(e.id)),(t.length!==0||n.garderVides&&!o.archive)&&i.push({cle:`membre:${o.id}`,type:`membre`,titre:o.archive?O.archives.mention(o.prenom):o.prenom,membre:o,tickets:J(t)})}if(!n.complets)return i;let o=/* @__PURE__ */ new Map;for(let t of e)a.has(t.id)||t.assignes.length>0||!t.groupe||t.statut===`idee`||(o.set(t.groupe,[...o.get(t.groupe)??[],t]),a.add(t.id));let s=[...[...t.groupes.keys()].filter(e=>o.has(e)),...[...o.keys()].filter(e=>!t.groupes.has(e))];for(let e of s){let n=t.groupes.get(e),r=n?.nom??e;i.push({cle:`groupe:${e}`,type:`groupe`,titre:O.personne.aPrendreCouloir(r),groupe:n,tickets:J(o.get(e)??[])})}let c=e.filter(e=>!a.has(e.id));return c.length&&i.push({cle:`sans`,type:`sans`,titre:O.personne.sansResponsable,tickets:J(c)}),i}function qr(e,t){return J(e.filter(e=>e.groupe===t&&e.assignes.length===0&&e.statut!==`idee`&&e.statut!==`fait`))}function Jr(e,t,n){let r=new Set(Y(t,e)??[...e.membres.keys()]),i=[];for(let a of ni(e)){if(!(t.groupe===a.id||a.membres.some(e=>r.has(e))))continue;let e=qr(n,a.id);e.length&&i.push({groupe:a,tickets:e})}return i}function Yr(e,t){let n=e.membres.get(t);if(!n||n.role!==`enfant`||!e.reglages.limite_en_cours_active)return null;let r=ut(e,t),i=e.reglages.limite_en_cours;return{n:r,limite:i,atteint:r>=i}}function Xr(e,t){let n=e.filter(e=>e.assignes.includes(t)),r=e=>n.filter(t=>t.statut===e).length;return O.personne.resume(r(`en_cours`),r(`a_faire`),r(`en_attente`))}function Zr(e,t){let n=0;for(let r of e.tickets.values())(r.statut===`a_faire`||r.statut===`en_cours`)&&r.assignes.includes(t)&&(n+=1);return n}function Qr(e){let t=e.filter(e=>e.statut!==`idee`);return{total:t.length,idees:e.length-t.length,faits:t.filter(e=>e.statut===`fait`).length}}function $r(e,t){return e.filter(e=>e.projet===t&&(e.statut===`a_faire`||e.statut===`en_cours`||e.statut===`en_attente`)).length}function ei(e,t){return O.compteur(e,t.archiver_fait?O.faitsRecents(t.archiver_fait_apres_jours):O.faitsTous)}function X(e){return[...e.projets.values()].filter(e=>!e.archive)}function ti(e){return[...e.membres.values()].filter(e=>!e.archive)}function ni(e){return[...e.groupes.values()].filter(e=>!e.archive)}function ri(e){return ni(e).filter(e=>e.id!==`tout_le_monde`&&e.regle_auto!==`tous`)}function ii(e,t,n){let r=new Set(e??n);r.has(t)?r.delete(t):r.add(t);let i=n.filter(e=>r.has(e));return i.length===0||i.length===n.length?null:i}P(`kf-barre-filtres`,class extends F{static properties={ctx:{attribute:!1},vue:{attribute:!1},compteur:{type:String}};constructor(){super(),this.compteur=``}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=X(e),n=t.map(e=>e.id),r=new Set(this.vue.projets??n),i=ti(e),a=i.map(e=>e.id),o=this.vue.groupe===null?this.vue.membres:null,s=[[`aucun`,O.filtres.aucun],[`projet`,O.filtres.projet],[`personne`,O.filtres.personne]];return x`<div class="filtres" role="group" aria-label=${O.filtres.groupe}>
      <span class="etiquette-filtre">${O.filtres.projets}</span>
      <div class="groupe-puces">
        ${t.map(e=>x`<button
            type="button"
            class="puce"
            aria-pressed=${r.has(e.id)?`true`:`false`}
            @click=${()=>this._changer({projets:ii(this.vue.projets,e.id,n)})}
          >
            <span class="pastille" style=${I({background:H(e.couleur)})}></span>${e.nom}
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${O.filtres.personnes}</span>
      <div class="groupe-puces">
        <button
          type="button"
          class="puce"
          aria-pressed=${this.vue.groupe===null&&this.vue.membres===null?`true`:`false`}
          @click=${()=>this._changer({groupe:null,membres:null})}
        >
          ${O.filtres.toutLeMonde}
        </button>
        ${ri(e).map(e=>x`<button
            type="button"
            class="puce"
            aria-pressed=${this.vue.groupe===e.id?`true`:`false`}
            @click=${()=>this._changer({groupe:e.id,membres:null})}
          >
            ${e.nom}
          </button>`)}
        ${i.map(e=>x`<button
            type="button"
            class="puce avatar-seul"
            aria-label=${e.prenom}
            title=${e.prenom}
            aria-pressed=${o?.includes(e.id)?`true`:`false`}
            @click=${()=>this._changer({groupe:null,membres:ii(o??[],e.id,a)??null})}
          >
            <kf-avatar .membre=${e} .taille=${32}></kf-avatar>
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${O.filtres.regrouper}</span>
      <div class="segment">
        ${s.map(([e,t])=>x`<button
            type="button"
            aria-pressed=${this.vue.regroupement===e?`true`:`false`}
            @click=${()=>this._changer({regroupement:e})}
          >
            ${t}
          </button>`)}
      </div>
      <span class="compteur">${this.compteur}</span>
    </div>`}}),P(`kf-confirmation`,class extends F{static properties={titreTicket:{type:String}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.titreTicket=``}firstUpdated(){ar(this.querySelector(`dialog`)),this.querySelector(`button.annuler`)?.focus()}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){return x`<dialog
      role="alertdialog"
      aria-labelledby="kf-titre-confirmation"
      @cancel=${this._annuler}
      @click=${e=>U(e)&&this._annuler()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-confirmation">${O.confirmation.titre}</h2>
        <p>${this.titreTicket}</p>
        <p>${O.confirmation.texte}</p>
        <div class="boutons">
          <button type="button" class="bouton annuler" @click=${this._annuler}>
            ${O.actions.annuler}
          </button>
          <button type="button" class="bouton primaire confirmer" @click=${()=>this.surConfirmer()}>
            ${O.actions.ecarter}
          </button>
        </div>
      </div>
    </dialog>`}}),P(`kf-dialogue-attente`,class extends F{static properties={ticket:{attribute:!1},aujourdhui:{type:String},_motif:{state:!0},_relance:{state:!0}};surValider=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.aujourdhui=``,this._motif=``,this._relance=``}firstUpdated(){ar(this.querySelector(`dialog`)),this.querySelector(`input[name=motif]`)?.focus()}_valider(e){e.preventDefault();let t=this._motif.trim();!t||t.length>200||this.surValider({motif:t,relance_le:this._relance||null})}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){let e=this._motif.trim().length===0;return x`<dialog
      aria-labelledby="kf-titre-attente"
      @cancel=${this._annuler}
      @click=${e=>U(e)&&this._annuler()}
    >
      <form class="dialogue" method="dialog" @submit=${this._valider}>
        <h2 id="kf-titre-attente">${O.attente.titre(this.ticket.titre)}</h2>
        <label>
          ${O.attente.motif}
          <input
            name="motif"
            type="text"
            required
            maxlength=${200}
            placeholder=${O.attente.exemple}
            .value=${this._motif}
            @input=${e=>this._motif=e.target.value}
          />
        </label>
        <label>
          ${O.attente.relance}
          <input
            name="relance"
            type="date"
            min=${this.aujourdhui}
            .value=${this._relance}
            @input=${e=>this._relance=e.target.value}
          />
        </label>
        <div class="boutons">
          <button type="button" class="bouton" @click=${this._annuler}>${O.actions.annuler}</button>
          <button type="submit" class="bouton primaire" ?disabled=${e}>${O.attente.valider}</button>
        </div>
      </form>
    </dialog>`}});function ai(e){switch(e){case`deconnecte`:return O.etat.deconnecte;case`indisponible`:return O.etat.indisponible;case`session_expiree`:return O.etat.sessionExpiree;default:return``}}var oi=x`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"></path>
</svg>`,si=x`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`,ci=x`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z" stroke="currentColor" stroke-width="1.8" fill="none"></path>
  <path d="M19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7.6 7.6 0 0 1-2 1.2L14.8 21h-3.6l-.3-2.4a7.6 7.6 0 0 1-2-1.2l-1.9.7-2-3.4 1.6-1.2a7.7 7.7 0 0 1 0-2.4L3 9.9l2-3.4 1.9.7a7.6 7.6 0 0 1 2-1.2L9.2 3h3.6l.3 2.4a7.6 7.6 0 0 1 2 1.2l1.9-.7 2 3.4-1.6 1.2a7.7 7.7 0 0 1 0 2.4z" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"></path>
</svg>`;P(`kf-entete`,class extends F{static properties={ctx:{attribute:!1},vue:{attribute:!1},epinglees:{attribute:!1},courante:{attribute:!1},etatClient:{type:String},etroit:{type:Boolean},menuVues:{type:Boolean},enfant:{attribute:!1},ecran:{type:Boolean},creation:{type:String},parametres:{type:Boolean}};surCreer=()=>void 0;surParametres=()=>void 0;surOnglet=()=>void 0;surRecherche=()=>void 0;surMenuVues=()=>void 0;surPasMoi=()=>void 0;constructor(){super(),this.ctx=null,this.vue=null,this.epinglees=[],this.courante=null,this.etatClient=`arrete`,this.etroit=!1,this.menuVues=!1,this.enfant=null,this.ecran=!1,this.creation=``,this.parametres=!1}_boutonsP1d(){let e=this.ctx?.actif??!1;return x`${this.creation?x`<button
          type="button"
          class="bouton primaire creer"
          ?disabled=${!e}
          aria-label=${this.creation===`complet`?O.creation.nouveauTicket:O.creation.jaiUneIdee}
          @click=${()=>this.surCreer()}
        >
          + ${this.etroit?C:this.creation===`complet`?O.creation.nouveauTicket:O.creation.jaiUneIdee}
        </button>`:C}
    ${this.parametres?x`<button
          type="button"
          class="bouton-icone roue"
          aria-label=${O.parametres.entree}
          title=${O.parametres.entree}
          @click=${()=>this.surParametres()}
        >
          ${ci}
        </button>`:C}`}_menuHA(){this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}_indicateur(){return x`<span class="puce-etat" role="status" aria-live="polite">${ai(this.etatClient)}</span>`}_choixCourant(){return this.vue?this.courante?`enr:${this.courante}`:this.ctx&&Ir(this.vue,this.ctx.acteur)?`mes-taches`:this.vue.type:``}_qui(){return this.enfant?x`<span class="qui"
        ><kf-avatar .membre=${this.enfant} .taille=${36}></kf-avatar>${O.ecran.tuEs(this.enfant.prenom)}</span
      >
      <button type="button" class="bouton" @click=${()=>this.surPasMoi()}>${O.ecran.pasMoi}</button>`:C}_etroit(){let e=this._choixCourant(),t=this.ctx?.acteur,n=t?.membreId?this.ctx?.etat.membres.get(t.membreId):void 0,r=[...t?.membreId?[[`mes-taches`,O.vues.mesTaches]]:[],[`globale`,O.vues.globale],[`projet`,O.vues.projet],[`personne`,O.vues.personne],...this.epinglees.map(e=>[`enr:${e.id}`,e.nom])];return x`<header class="entete">
      <button type="button" class="bouton-icone" aria-label=${O.mobile.menu} @click=${this._menuHA}>
        ${oi}
      </button>
      <h1>${O.titre}</h1>
      ${this._indicateur()}
      ${n&&!this.enfant?x`<kf-avatar .membre=${n} .taille=${36}></kf-avatar>`:C}
      ${this.vue&&(!this.ecran||this.enfant)?x`<select
            class="liste-vues"
            aria-label=${O.vues.choisir}
            .value=${K(e)}
            @change=${e=>this.surOnglet(e.target.value)}
          >
            ${r.map(([t,n])=>x`<option value=${t} ?selected=${t===e}>${n}</option>`)}
          </select>`:C}
      ${this.menuVues?x`<button type="button" class="bouton petit" @click=${()=>this.surMenuVues()}>
            ${O.vues.menu}
          </button>`:C}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}render(){if(this.etroit)return this._etroit();let e=this.vue,t=[[`globale`,O.vues.globale],[`projet`,O.vues.projet],[`personne`,O.vues.personne]],n=e&&!(this.ecran&&!this.enfant);return x`<header class="entete">
      <h1>${O.titre}</h1>
      ${n?x`<nav class="onglets-vues" aria-label=${O.vues.menu}>
            ${t.map(([t,n])=>x`<button
                type="button"
                aria-current=${!this.courante&&e?.type===t?`page`:`false`}
                @click=${()=>this.surOnglet(t)}
              >
                ${n}
              </button>`)}
            ${this.epinglees.map(e=>x`<button
                type="button"
                data-vue=${e.id}
                aria-current=${this.courante===e.id?`page`:`false`}
                @click=${()=>this.surOnglet(`enr:${e.id}`)}
              >
                ${e.nom}
              </button>`)}
          </nav>`:C}
      ${this._indicateur()}
      <span class="espace"></span>
      ${e?.type===`globale`?x`<label class="recherche">
            ${si}
            <input
              type="search"
              placeholder=${O.filtres.rechercher}
              aria-label=${O.filtres.rechercher}
              .value=${e.recherche}
              @input=${e=>this.surRecherche(e.target.value)}
            />
          </label>`:C}
      ${this.menuVues?x`<button type="button" class="bouton" aria-haspopup="dialog" @click=${()=>this.surMenuVues()}>
            ${O.vues.menu}
          </button>`:C}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}});var li=0;P(`kf-confirmation-inline`,class extends F{static properties={texte:{type:String},libelle:{type:String},danger:{type:Boolean},occupe:{type:Boolean}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;_id=`kf-confirmation-${++li}`;constructor(){super(),this.texte=``,this.libelle=``,this.danger=!1,this.occupe=!1}firstUpdated(){this.querySelector(`button.annuler`)?.focus()}_touche=e=>{e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),this.surAnnuler())};render(){return x`<div
      class="confirmation-inline"
      role="alertdialog"
      aria-labelledby=${this._id}
      @keydown=${this._touche}
    >
      <p id=${this._id}>${this.texte}</p>
      <div class="boutons">
        <button type="button" class="bouton annuler" @click=${()=>this.surAnnuler()}>
          ${O.actions.annuler}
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
    </div>`}});var ui=[{emoji:`🧸`,libelle:`Jouets`},{emoji:`🪥`,libelle:`Dents`},{emoji:`🛏️`,libelle:`Lit`},{emoji:`🍽️`,libelle:`Table`},{emoji:`🧺`,libelle:`Linge`},{emoji:`🐱`,libelle:`Animal`},{emoji:`🐶`,libelle:`Chien`},{emoji:`📚`,libelle:`Devoirs`},{emoji:`🎒`,libelle:`Cartable`},{emoji:`🎹`,libelle:`Instrument`},{emoji:`🛒`,libelle:`Courses`},{emoji:`🧹`,libelle:`Ménage`},{emoji:`🧽`,libelle:`Vaisselle`},{emoji:`🗑️`,libelle:`Poubelles`},{emoji:`🚿`,libelle:`Douche`},{emoji:`🛁`,libelle:`Bain`},{emoji:`👕`,libelle:`Habits`},{emoji:`🌱`,libelle:`Plantes`},{emoji:`🍳`,libelle:`Cuisine`},{emoji:`🚗`,libelle:`Voiture`},{emoji:`⚽`,libelle:`Sport`},{emoji:`🎨`,libelle:`Dessin`},{emoji:`🔧`,libelle:`Bricolage`},{emoji:`📞`,libelle:`Appel`},{emoji:`🎁`,libelle:`Cadeau`},{emoji:`🏖️`,libelle:`Vacances`},{emoji:`💊`,libelle:`Médicament`},{emoji:`🦷`,libelle:`Dentiste`}],di=[[`broom`,`balai ménage nettoyer`],[`vacuum`,`aspirateur ménage`],[`spray-bottle`,`produit ménage nettoyer vitres`],[`washing-machine`,`machine à laver lessive linge`],[`tumble-dryer`,`sèche-linge linge`],[`hanger`,`cintre habits ranger`],[`tshirt-crew`,`tee-shirt habits vêtements`],[`shoe-sneaker`,`chaussures baskets`],[`iron`,`repassage fer linge`],[`dishwasher`,`lave-vaisselle vaisselle`],[`silverware-fork-knife`,`couverts table repas`],[`silverware-clean`,`vaisselle propre`],[`pot-steam`,`cuisine casserole repas`],[`chef-hat`,`cuisine cuisiner`],[`food-apple`,`pomme fruit goûter`],[`food`,`repas manger`],[`bread-slice`,`pain boulangerie petit-déjeuner`],[`cup`,`tasse boire`],[`coffee`,`café`],[`fridge`,`frigo réfrigérateur courses`],[`cart`,`courses chariot magasin`],[`basket`,`panier courses`],[`shopping`,`achats sac courses`],[`store`,`magasin commerce`],[`trash-can`,`poubelle déchets`],[`recycle`,`recyclage tri poubelle jaune`],[`delete-empty`,`vider poubelle`],[`bed`,`lit chambre dormir`],[`bed-king`,`grand lit chambre`],[`sleep`,`dormir sieste`],[`toothbrush`,`brosse à dents dents`],[`toothbrush-electric`,`brosse électrique dents`],[`tooth`,`dent dentiste`],[`shower`,`douche se laver`],[`bathtub`,`bain baignoire`],[`hand-wash`,`lavage des mains`],[`toilet`,`toilettes wc pot`],[`hair-dryer`,`sèche-cheveux coiffure`],[`content-cut`,`ciseaux coiffeur couper`],[`pill`,`médicament pilule santé`],[`medical-bag`,`trousse santé médecin`],[`hospital-box`,`médecin santé`],[`stethoscope`,`médecin docteur`],[`bandage`,`pansement bobo`],[`thermometer`,`thermomètre fièvre`],[`book-open-variant`,`livre lecture lire`],[`book-education`,`manuel école devoirs`],[`bookshelf`,`bibliothèque livres`],[`library`,`médiathèque bibliothèque`],[`school`,`école classe`],[`bag-personal`,`cartable sac à dos`],[`pencil`,`crayon écrire`],[`lead-pencil`,`crayon dessin`],[`notebook`,`cahier devoirs`],[`calculator`,`calcul maths`],[`abacus`,`boulier compter`],[`alphabetical`,`alphabet lettres lecture`],[`translate`,`langue anglais traduction`],[`flask`,`sciences expérience`],[`earth`,`terre géographie planète`],[`palette`,`peinture dessin couleurs`],[`brush`,`pinceau peinture`],[`draw`,`dessin dessiner`],[`scissors-cutting`,`découpage bricolage ciseaux`],[`piano`,`piano instrument musique`],[`guitar-acoustic`,`guitare instrument musique`],[`violin`,`violon instrument musique`],[`music`,`musique chanson`],[`microphone`,`chant micro`],[`headphones`,`casque écouter`],[`soccer`,`football foot ballon sport`],[`basketball`,`basket ballon sport`],[`tennis`,`tennis raquette sport`],[`swim`,`natation piscine nager`],[`bike`,`vélo bicyclette`],[`run`,`course courir sport`],[`dance-ballroom`,`danse`],[`karate`,`judo karaté sport`],[`horse`,`cheval équitation poney`],[`skateboard`,`skate planche`],[`gamepad-variant`,`jeux vidéo console manette`],[`puzzle`,`puzzle jeu`],[`cards-playing`,`cartes jeu de société`],[`dice-5`,`dé jeu de société`],[`chess-knight`,`échecs jeu`],[`toy-brick`,`lego briques jouets`],[`teddy-bear`,`nounours peluche jouets doudou`],[`kite`,`cerf-volant jouer`],[`television`,`télé film dessin animé`],[`movie`,`film cinéma`],[`popcorn`,`popcorn cinéma`],[`cat`,`chat animal`],[`dog`,`chien animal promener`],[`dog-side`,`chien promenade`],[`fish`,`poisson aquarium`],[`rabbit`,`lapin animal`],[`bird`,`oiseau animal`],[`paw`,`patte animal nourrir`],[`bone`,`os chien`],[`sprout`,`pousse plante jardin`],[`flower`,`fleur jardin`],[`watering-can`,`arrosoir arroser plantes`],[`tree`,`arbre jardin`],[`leaf`,`feuille ramasser jardin`],[`grass`,`herbe gazon pelouse`],[`mower`,`tondeuse tondre pelouse`],[`shovel`,`pelle jardin`],[`hammer`,`marteau bricolage`],[`hammer-wrench`,`outils bricolage réparer`],[`wrench`,`clé réparer bricolage`],[`screwdriver`,`tournevis bricolage`],[`saw-blade`,`scie bricolage`],[`format-paint`,`peindre peinture murs`],[`lightbulb`,`ampoule lumière`],[`power-plug`,`prise électricité`],[`water`,`eau`],[`water-pump`,`plomberie fuite`],[`pipe-wrench`,`plombier plomberie`],[`home`,`maison`],[`home-variant`,`maison logis`],[`sofa`,`canapé salon`],[`door`,`porte`],[`window-closed`,`fenêtre vitres`],[`garage`,`garage`],[`key`,`clé clés`],[`car`,`voiture`],[`car-wash`,`laver la voiture`],[`gas-station`,`essence plein carburant`],[`bus`,`bus transport`],[`train`,`train voyage`],[`airplane`,`avion voyage vacances`],[`bag-suitcase`,`valise bagages voyage`],[`beach`,`plage vacances mer`],[`tent`,`camping tente`],[`map`,`carte voyage`],[`passport`,`passeport papiers`],[`calendar`,`calendrier date`],[`calendar-check`,`rendez-vous agenda`],[`clock-outline`,`heure horloge`],[`alarm`,`réveil alarme`],[`bell`,`cloche rappel`],[`phone`,`téléphone appeler appel`],[`email`,`courriel mail lettre`],[`mailbox`,`boîte aux lettres courrier`],[`file-document`,`papiers document administratif`],[`cash`,`argent payer`],[`piggy-bank`,`tirelire économies`],[`credit-card`,`carte bancaire payer`],[`gift`,`cadeau anniversaire`],[`cake-variant`,`gâteau anniversaire`],[`party-popper`,`fête`],[`balloon`,`ballon fête`],[`heart`,`cœur amour`],[`star`,`étoile`],[`emoticon-happy`,`content sourire`],[`hand-heart`,`aider coup de main`],[`account-group`,`famille groupe`],[`baby-face`,`bébé`],[`baby-carriage`,`poussette bébé`],[`human-male-child`,`enfant`],[`weight-lifter`,`sport musculation`],[`meditation`,`calme yoga`],[`church`,`église`],[`hospital-building`,`hôpital`],[`laptop`,`ordinateur`],[`cellphone`,`portable smartphone`],[`printer`,`imprimante imprimer`],[`camera`,`photo appareil`],[`umbrella`,`parapluie pluie`],[`weather-sunny`,`soleil beau temps`],[`snowflake`,`neige hiver`],[`pine-tree`,`sapin noël`],[`candle`,`bougie`]].map(([e,t])=>({nom:`mdi:${e}`,mots:t}));function fi(e){return e.normalize(`NFD`).replace(/\p{M}/gu,``).toLowerCase().trim()}function pi(e,t=48){let n=fi(e).split(/\s+/).filter(Boolean);return di.filter(e=>{let t=fi(`${e.nom} ${e.mots}`);return n.every(e=>t.includes(e))}).slice(0,t)}P(`kf-recherche-icone`,class extends F{static properties={valeur:{type:String},_recherche:{state:!0}};surChoisir=()=>void 0;constructor(){super(),this.valeur=``,this._recherche=``}_picker(){return customElements.get(`ha-icon-picker`)?x`<div class="picker-ha">
      <ha-icon-picker
        .value=${this.valeur.startsWith(`mdi:`)?this.valeur:``}
        .label=${O.icones.picker}
        @value-changed=${e=>{let t=e.detail?.value??``;Kt(t)&&this.surChoisir(t)}}
      ></ha-icon-picker>
    </div>`:C}render(){let e=this._recherche.trim(),t=pi(e),n=Kt(e)&&!t.some(t=>t.nom===e);return x`<div class="recherche-icone">
      ${this._picker()}
      <input
        type="search"
        class="champ"
        aria-label=${O.icones.titre}
        placeholder=${O.icones.recherche}
        .value=${this._recherche}
        @input=${e=>this._recherche=e.target.value}
      />
      <div class="grille-icones" role="listbox" aria-label=${O.icones.titre}>
        ${n?x`<button
              type="button"
              role="option"
              class="icone-choix manuel"
              aria-selected="false"
              @click=${()=>this.surChoisir(e)}
            >
              ${O.icones.utiliser(e)}
            </button>`:C}
        ${t.map(e=>x`<button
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
        ${!t.length&&!n?x`<span class="mention">${O.icones.aucune}</span>`:C}
      </div>
    </div>`}});var mi=x`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M20 20l-4.8-4.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"></path>
</svg>`,hi=0;P(`kf-selecteur-picto`,class extends F{static properties={valeur:{attribute:!1},origine:{attribute:!1},desactive:{type:Boolean},ouvert:{type:Boolean},erreur:{type:String}};surChoisir=()=>void 0;_id=`kf-picto-${++hi}`;constructor(){super(),this.valeur=null,this.origine=null,this.desactive=!1,this.ouvert=!1,this.erreur=``}_choisir(e){this.surChoisir(e)}render(){let e=this.valeur,t=e?.startsWith(`mdi:`)?e:null,n=e=>!!e&&!e.startsWith(`mdi:`)&&!ui.some(t=>t.emoji===e),r=n(e)?e:n(this.origine)?this.origine:null;return x`<div class="selecteur-picto">
      <span id=${this._id} class="etiquette-champ"
        >${O.fiche.picto} <span class="aide">· ${O.fiche.pictoAide}</span></span
      >
      <div
        class="grille-pictos"
        role="radiogroup"
        aria-labelledby=${this._id}
        aria-invalid=${this.erreur?`true`:`false`}
        aria-describedby=${this.erreur?`${this._id}-erreur`:C}
      >
        ${ui.map(t=>x`<button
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
        ${r?x`<button
              type="button"
              role="radio"
              class="picto-choix actuel"
              aria-checked=${e===r?`true`:`false`}
              aria-label=${O.fiche.pictoActuel(r)}
              title=${O.fiche.pictoActuel(r)}
              ?disabled=${this.desactive}
              @click=${()=>this._choisir(r)}
            >
              ${r}
            </button>`:C}
        ${t?x`<button
              type="button"
              role="radio"
              class="picto-choix mdi"
              aria-checked="true"
              aria-label=${t}
              title=${t}
              ?disabled=${this.desactive}
            >
              <kf-icone .icone=${t} .repli=${t.slice(4)}></kf-icone>
            </button>`:C}
        <button
          type="button"
          class="bouton petit chercher"
          aria-expanded=${this.ouvert?`true`:`false`}
          ?disabled=${this.desactive}
          @click=${()=>this.ouvert=!this.ouvert}
        >
          ${mi}${O.fiche.chercherIcone}
        </button>
        <button
          type="button"
          role="radio"
          class="bouton petit aucun"
          aria-checked=${e===null?`true`:`false`}
          ?disabled=${this.desactive}
          @click=${()=>this._choisir(null)}
        >
          ${O.fiche.aucun}
        </button>
      </div>
      ${this.erreur?x`<span class="erreur-champ" id="${this._id}-erreur">${this.erreur}</span>`:C}
      ${this.ouvert?x`<kf-recherche-icone
            .valeur=${t??``}
            .surChoisir=${e=>{this.ouvert=!1,this._choisir(e)}}
          ></kf-recherche-icone>`:C}
    </div>`}});var gi=3e3,_i=[`obligatoire`,`coup_de_main`],vi=[`basse`,`normale`,`haute`],yi=x`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path>
</svg>`;P(`kf-fiche`,class extends F{static properties={ctx:{attribute:!1},demande:{attribute:!1},ticket:{attribute:!1},simplifie:{type:Boolean},aujourdhui:{type:String},ouvrirIcones:{type:Boolean},_brouillon:{state:!0},_erreurs:{state:!0},_global:{state:!0},_envoi:{state:!0},_confirmation:{state:!0},_conflit:{state:!0},_onglet:{state:!0},_saisieEtiquette:{state:!0},_texteSauve:{state:!0},_succes:{state:!0},_choixIdee:{state:!0},_regle:{state:!0},_erreursRepeter:{state:!0},_recalculer:{state:!0},_apercuRegle:{state:!0}};api=null;surFermer=()=>void 0;_origine=null;_initial=null;_regleOrigine=null;_regleInitiale=null;_minuterieSucces=null;constructor(){super(),this.ticket=void 0,this.simplifie=!1,this.aujourdhui=``,this.ouvrirIcones=!1,this._brouillon=null,this._erreurs={},this._global=null,this._envoi=!1,this._confirmation=null,this._conflit=null,this._onglet=`ecrire`,this._saisieEtiquette=``,this._texteSauve=null,this._succes=null,this._choixIdee=`idee`,this._regle=null,this._erreursRepeter={},this._recalculer=!1,this._apercuRegle=null}set confirmationInitiale(e){this._confirmation=e}disconnectedCallback(){super.disconnectedCallback(),this._minuterieSucces!==null&&clearTimeout(this._minuterieSucces),this._minuterieSucces=null}_fermerApresEnvoi(){this.isConnected&&this.surFermer()}willUpdate(){if(!this._brouillon){let e=this.demande;e.mode===`edition`&&this.ticket?(this._origine=this.ticket,this._brouillon=Zt(this.ticket,this.ctx.etat),this._initial=this._brouillon,this._initialiserRegle()):e.mode===`creation`&&(this._brouillon=Xt(this.ctx.etat,e.statut,e.projet),this._initial=this._brouillon,this._initialiserRegle(),this._choixIdee=e.statut===`a_faire`&&this.ctx.etat.reglages.enfants_creent_directement?`moi`:`idee`)}let e=this._origine;e&&this.ticket&&!this._envoi&&this.ticket.version>e.version&&this._conflit===null&&(this._conflit=`ailleurs`)}firstUpdated(){ar(this.querySelector(`dialog`)),this.querySelector(`input[name=titre]`)?.focus(),this._regleOrigine&&this._lireApercuRegle()}get _regleEditee(){let e=this._origine?.recurrence_id;return e?this.ctx.etat.recurrences.get(e):void 0}get _situation(){return this.demande.mode===`creation`?`creation`:this._regleOrigine?`edition`:`conversion`}get _repete(){return!!(this._regle&&this._regle.frequence!==`une_fois`&&this._repeterDesactive()===null)}_initialiserRegle(){let e=this._regleEditee;this._regleOrigine=e??null,this._regle=e?Dn(e):Cn(this.aujourdhui),this._regleInitiale=this._regle,this._recalculer=!1,this._erreursRepeter={}}async _lireApercuRegle(){let e=this._regleOrigine,t=this.api;if(e&&t)try{let n=await t.apercuRecurrence({recurrence_id:e.id,nombre:1});this.isConnected&&(this._apercuRegle=n)}catch{}}_repeterDesactive(){if(this.demande.mode!==`edition`||this._regleOrigine)return null;let e=this._origine?.statut;if(e===`idee`)return O.recurrence.desactiveIdee;if(e===`fait`)return O.recurrence.desactiveFait;let t=this._brouillon?.statut;return t===`fait`?O.recurrence.desactiveColonneFait:t===`idee`?O.recurrence.desactiveColonneIdee:null}_changerRegle(e){let t=this._regle,n=e;t&&t.frequence!==e.frequence&&(n=wn(t,e.frequence,this._b),this.demande.mode===`creation`&&n.frequence!==`une_fois`&&this._maj({statut:`a_faire`})),this._regle=n,Object.keys(this._erreursRepeter).length&&(this._erreursRepeter={})}_suivanteEnClair(){let e=this._regleEditee,t=this._apercuRegle,n=t?.prochaines[0];return!e?.active||!n||t.carte_ouverte!==this._origine?.id?null:$n(n,this.ctx.etat)}_echecRegle(e){if(k(e)===`version_conflict`){this._conflit=`refus`,this._global=null;return}let{repeter:t,fiche:n,global:r}=Wn(e);this._erreursRepeter=t,this._erreurs=n,this._global=r,this._focusErreur()}get _b(){return this._brouillon}_maj(e){this._brouillon={...this._b,...e};let t=Object.keys(e);if(t.length&&Object.keys(this._erreurs).length){let e={...this._erreurs},n={statut:`colonne`,echeanceDate:`echeance`,echeanceHeure:`heure`,relance:`relance`,groupe:`assignes`};for(let r of t)delete e[n[r]??r];this._erreurs=e}}get _disparu(){return this.demande.mode===`edition`&&!this.ticket}_fermer=e=>{e?.preventDefault(),this.surFermer()};get _modifie(){if(this._succes||!this._initial||!this._brouillon)return!1;let e=this._regle!==null&&this._regleInitiale!==null&&JSON.stringify(this._regle)!==JSON.stringify(this._regleInitiale);return on(this._initial,this._brouillon)||e||this._saisieEtiquette.trim()!==``}_fermerSiRienAPerdre(){this._modifie?this._confirmation=`abandonner`:this.surFermer()}_surAnnulation=e=>{e.preventDefault(),this._confirmation?this._confirmation=null:this._fermerSiRienAPerdre()};async _focusErreur(){await this.updateComplete;let e=pn.find(e=>this._erreurs[e]);if(e)this.querySelector(`[data-champ="${e}"]`)?.focus();else{let e=[`rythme`,`jours`,`debut`,`heure`,`qui`,`fin`].find(e=>this._erreursRepeter[e]);if(e){await this.querySelector(`kf-repeter`)?.updateComplete,this.querySelector(`[data-champ="repeter-${e}"]`)?.focus();return}this.querySelector(`.erreur-globale`)?.focus()}}_echec(e){if(k(e)===`version_conflict`){this._conflit=`refus`,this._global=null;return}let{champs:t,global:n}=fn(e);this._erreurs=t,this._global=n,this._focusErreur()}async _executer(e){if(!this.api||this._envoi)return!1;this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){return this._echec(e),!1}finally{this._envoi=!1}}async _enregistrer(e){e?.preventDefault();let t=this.api;if(!t||this._disparu)return;let n=this._b,r=this.simplifie?ln(n):cn(n,this._origine?.picto??null);if(this._erreurs=r,Object.keys(r).length){this._focusErreur();return}if(this.simplifie){let e=this.ctx.acteur.membreId,r=this.ctx.etat.reglages.enfants_creent_directement&&this._choixIdee===`moi`,i={titre:n.titre.trim(),projet:n.projet,statut:r?`a_faire`:`idee`};if(r&&e&&(i.assignes=[e]),n.picto&&(i.picto=n.picto),await this._executer(()=>t.creer(i))){if(!this.isConnected)return;this._succes=r?O.fiche.ticketCree:O.fiche.ideePartie,this._minuterieSucces=setTimeout(()=>{this._minuterieSucces=null,this._fermerApresEnvoi()},gi)}return}if(this._regleOrigine){await this._enregistrerCarteRecurrente(t);return}let i=this._regle;if(i&&this._repete){let e=Vn(i,!0);if(this._erreursRepeter=e,Object.keys(e).length){this._focusErreur();return}}if(this.demande.mode===`creation`){if(i&&this._repete){let e=Rn(i,In(n,i));await this._executerRegle(()=>t.creerRecurrence(e))&&this._fermerApresEnvoi();return}await this._executer(()=>t.creer(sn(n)))&&this._fermerApresEnvoi();return}let a=this._origine,o=an(a,n);if(i&&this._repete){let e=a;if(Object.keys(o).length){if(!await this._executer(async()=>{e=await t.modifier(a.id,a.version,o)}))return;this._recalerOrigine(e)}let n={...Rn(i,In(this._b,i)),ticket_id:e.id,version:e.version};await this._executerRegle(()=>t.creerRecurrence(n))&&this._fermerApresEnvoi()}else Object.keys(o).length?await this._executer(()=>t.modifier(a.id,a.version,o))&&this._fermerApresEnvoi():this.surFermer()}async _enregistrerCarteRecurrente(e){let t=this._regleOrigine,n=this._regle,r=Vn(n,!1);if(this._erreursRepeter=r,Object.keys(r).length){this._focusErreur();return}let i=this._origine,a=this._b,o=an(i,a),s=zn(t,n,Ln(t.modele,i,a,n));if(this._recalculer&&Fn(t,n)&&Object.keys(s).length&&(s.recalculer_carte_ouverte=!0),!Object.keys(o).length&&!Object.keys(s).length){this.surFermer();return}let c=async()=>{if(!Object.keys(o).length)return!0;let t=i,n=await this._executer(async()=>{t=await e.modifier(i.id,i.version,o)});return n&&this._recalerOrigine(t),n},l=async()=>{if(!Object.keys(s).length)return!0;let n={},r=await this._executerRegle(async()=>{n.resultat=await e.modifierRecurrence(t.id,t.version,s)});return r&&n.resultat&&this._recalerRegle(n.resultat.recurrence),r};if(o.statut===`fait`){if(delete s.recalculer_carte_ouverte,!await l()||!await c())return}else if(!await c()||!await l())return;this._fermerApresEnvoi()}_recalerRegle(e){this._regleOrigine=e,this._regleInitiale=this._regle}_recalerOrigine(e){this._origine=e,this._initial=Zt(e,this.ctx.etat),this._conflit===`ailleurs`&&(this._conflit=null)}async _executerRegle(e){if(!this.api||this._envoi)return!1;this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){return this._echecRegle(e),!1}finally{this._envoi=!1}}async _valider(){let e=this.api,t=this._origine;if(!e||!t||this._disparu)return;let n=this._b,r=cn(n,t.picto);this._erreurs=r,Object.keys(r).length?this._focusErreur():await this._executer(async()=>{let r=an(t,n,{sansNature:!0}),i=t;Object.keys(r).length&&(i=await e.modifier(t.id,t.version,r),this._origine=i,this._conflit===`ailleurs`&&(this._conflit=null)),await e.valider(i,n.natureTouchee?n.nature:void 0)})&&this._fermerApresEnvoi()}async _confirmer(){let e=this.api,t=this._origine,n=this._confirmation;if(!e||!t||!n||n===`abandonner`)return;if(n===`arreter`){await this._activerRegle(!1);return}let r=await this._executer(()=>n===`ecarter`?e.ecarter(t):n===`archiver`?e.archiver(t):e.supprimer(t));this._confirmation=null,r&&this._fermerApresEnvoi()}async _activerRegle(e){let t=this.api,n=this._regleOrigine;if(!t||!n)return;let r=await this._executerRegle(()=>t.activerRecurrence(n.id,n.version,e));this._confirmation=null,r&&this._fermerApresEnvoi()}_recharger(){let e=this.ticket;if(!e)return;let t=this._b.description,n=this._origine?.description??``;this._texteSauve=t!==n&&t!==e.description?t:null,this._origine=e,this._brouillon=Zt(e,this.ctx.etat),this._initial=this._brouillon,this._initialiserRegle(),this._regleOrigine&&this._lireApercuRegle(),this._conflit=null,this._erreurs={},this._global=null}_ajouterEtiquettes(){this._saisieEtiquette.trim()&&(this._maj({etiquettes:hn(this._b.etiquettes,this._saisieEtiquette)}),this._saisieEtiquette=``)}_aria(e){let t=this._erreurs[e];return{invalide:t?`true`:`false`,decrit:t?`kf-fiche-erreur-${e}`:void 0}}_erreur(e){let t=this._erreurs[e];return t?x`<span class="erreur-champ" id="kf-fiche-erreur-${e}">${t}</span>`:C}_pictoGrand(){let e=this._b.picto,t=Gt(e);return!e||!t?C:x`<span class="picto-grand" role="img" aria-label=${O.fiche.pictoChoisi}
      >${t===`emoji`?e:x`<kf-icone .icone=${e} .repli=${e.slice(4)}></kf-icone>`}</span
    >`}_champTitre(){let e=this._aria(`titre`);return x`<div class="champ-fiche">
      <label for="kf-fiche-titre">${O.fiche.titre}</label>
      <div class="ligne-titre">
        ${this._pictoGrand()}
        <input
          id="kf-fiche-titre"
          name="titre"
          data-champ="titre"
          class="champ"
          maxlength=${200}
          required
          placeholder=${O.fiche.titreExemple}
          aria-invalid=${e.invalide}
          aria-describedby=${e.decrit??C}
          .value=${K(this._b.titre)}
          @input=${e=>this._maj({titre:e.target.value})}
        />
      </div>
      ${this._erreur(`titre`)}
    </div>`}_champProjet(e){let{etat:t}=this.ctx,n=this._b,r=[...t.projets.values()].filter(e=>!e.archive||e.id===n.projet),i=this._aria(`projet`);return x`<div class="champ-fiche">
      <label for="kf-fiche-projet">${O.fiche.projet}</label>
      <select
        id="kf-fiche-projet"
        data-champ="projet"
        class="champ"
        ?disabled=${e}
        aria-invalid=${i.invalide}
        aria-describedby=${i.decrit??C}
        .value=${K(n.projet)}
        @change=${e=>{this._brouillon=$t(this._b,e.target.value,t)}}
      >
        ${r.map(e=>x`<option value=${e.id} ?selected=${e.id===n.projet}>
            ${e.nom}${e.archive?` (${O.fiche.archive})`:``}
          </option>`)}
      </select>
      ${this._erreur(`projet`)}
    </div>`}_radios(e,t,n,r,i,a,o,s=!1){let c=this._aria(o);return x`<div class="champ-fiche">
      <span id=${e} class="etiquette-champ">${t}</span>
      <div
        class="segment-fiche"
        role="radiogroup"
        aria-labelledby=${e}
        aria-invalid=${c.invalide}
        aria-describedby=${c.decrit??C}
      >
        ${n.map((e,t)=>x`<button
            type="button"
            role="radio"
            data-valeur=${e}
            data-champ=${t===0?o:C}
            aria-checked=${e===r?`true`:`false`}
            ?disabled=${this._envoi||s}
            @click=${()=>a(e)}
          >
            ${i(e)}
          </button>`)}
      </div>
      ${this._erreur(o)}
    </div>`}_champAttente(){let e=this._b,t=this._aria(`motif`),n=this._aria(`relance`);return x`<div class="rang-fiche">
      <div class="champ-fiche large">
        <label for="kf-fiche-motif">${O.fiche.motif}</label>
        <input
          id="kf-fiche-motif"
          data-champ="motif"
          class="champ"
          maxlength=${200}
          placeholder=${O.fiche.motifExemple}
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??C}
          .value=${K(e.motif)}
          @input=${e=>this._maj({motif:e.target.value})}
        />
        ${this._erreur(`motif`)}
      </div>
      <div class="champ-fiche">
        <label for="kf-fiche-relance">${O.fiche.relance}</label>
        <input
          id="kf-fiche-relance"
          data-champ="relance"
          class="champ"
          type="date"
          min=${this.aujourdhui||C}
          aria-invalid=${n.invalide}
          aria-describedby=${n.decrit??C}
          .value=${K(e.relance)}
          @input=${e=>this._maj({relance:e.target.value})}
        />
        ${this._erreur(`relance`)}
      </div>
    </div>`}_champAssignes(e=O.fiche.assignes){let{etat:t}=this.ctx,n=this._b,r=this._aria(`assignes`);return x`<div class="champ-fiche">
      <span id="kf-fiche-lbl-qui" class="etiquette-champ">${e}</span>
      <div
        class="groupe-puces"
        role="group"
        aria-labelledby="kf-fiche-lbl-qui"
        aria-invalid=${r.invalide}
        aria-describedby=${r.decrit??C}
      >
        ${[...t.membres.values()].filter(e=>!e.archive||n.assignes.includes(e.id)).map((e,t)=>{let r=n.assignes.includes(e.id);return x`<button
            type="button"
            class="puce membre"
            data-membre=${e.id}
            data-champ=${t===0?`assignes`:C}
            aria-pressed=${r?`true`:`false`}
            @click=${()=>this._maj({assignes:this._b.assignes.includes(e.id)?this._b.assignes.filter(t=>t!==e.id):[...this._b.assignes,e.id]})}
          >
            <kf-avatar .membre=${e} .taille=${24}></kf-avatar>${e.archive?O.archives.mention(e.prenom):e.prenom}
          </button>`})}
        <span class="mention ou-groupe">${O.fiche.ouGroupe}</span>
        ${[...t.groupes.values()].filter(e=>!e.archive||n.groupe===e.id).map(e=>{let t=n.groupe===e.id;return x`<button
            type="button"
            class="puce"
            data-groupe=${e.id}
            aria-pressed=${t?`true`:`false`}
            @click=${()=>this._maj({groupe:this._b.groupe===e.id?null:e.id})}
          >
            ${e.archive?O.archives.mention(e.nom):e.nom}
          </button>`})}
      </div>
      ${this._erreur(`assignes`)}
    </div>`}_champEcheance(){let e=this._b,t=this._aria(`echeance`),n=this._aria(`heure`);return x`<div class="champ-fiche">
      <label for="kf-fiche-echeance">${O.fiche.echeance}</label>
      <div class="ligne-echeance">
        <input
          id="kf-fiche-echeance"
          data-champ="echeance"
          class="champ"
          type="date"
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??C}
          .value=${K(e.echeanceDate)}
          @input=${e=>{let t=e.target.value;this._maj(t?{echeanceDate:t}:{echeanceDate:``,echeanceHeure:``})}}
        />
        <input
          data-champ="heure"
          class="champ"
          type="time"
          aria-label=${O.fiche.heure}
          ?disabled=${!e.echeanceDate&&!e.echeanceHeure}
          aria-invalid=${n.invalide}
          aria-describedby=${n.decrit??C}
          .value=${K(e.echeanceHeure)}
          @input=${e=>this._maj({echeanceHeure:e.target.value})}
        />
      </div>
      ${this._erreur(`echeance`)} ${this._erreur(`heure`)}
    </div>`}_champNature(){let{etat:e}=this.ctx,t=this._b,n=Qt(t,e),r=e.projets.get(t.projet),i=this.demande.mode===`edition`&&this._origine?.statut===`idee`,a=this.demande.mode===`creation`?O.fiche.natureProjet(r?.nom??``,O.natures[r?.nature_par_defaut??`coup_de_main`]):i&&!t.natureTouchee?O.fiche.natureIdee:O.fiche.natureTicket;return x`${this._radios(`kf-fiche-lbl-nature`,x`${O.fiche.nature} <span class="aide">· ${O.fiche.natureAide}</span>`,_i,n,e=>e===`coup_de_main`?O.natures.coupDeMainEtoile:O.natures.obligatoire,e=>this._brouillon=en(this._b,e),`nature`)}
      <span class="aide aide-nature">${a}</span>`}_champDescription(){let e=this._b,t=this._aria(`description`);return x`<div class="champ-fiche">
      <div class="tete-description">
        <label for="kf-fiche-description">${O.fiche.description}</label>
        <div class="onglets-description" role="tablist">
          ${[`ecrire`,`apercu`].map(e=>x`<button
              type="button"
              role="tab"
              aria-selected=${this._onglet===e?`true`:`false`}
              @click=${()=>this._onglet=e}
            >
              ${e===`ecrire`?O.fiche.ecrire:O.fiche.apercu}
            </button>`)}
        </div>
      </div>
      ${this._onglet===`ecrire`?x`<textarea
            id="kf-fiche-description"
            data-champ="description"
            class="champ"
            rows="4"
            maxlength=${qt}
            aria-invalid=${t.invalide}
            aria-describedby=${t.decrit??C}
            .value=${K(e.description)}
            @input=${e=>this._maj({description:e.target.value})}
          ></textarea>`:x`<div class="description apercu-markdown" role="tabpanel">
            ${e.description.trim()?x`<kf-markdown .texte=${e.description}></kf-markdown>`:x`<span class="mention">${O.fiche.apercuVide}</span>`}
          </div>`}
      ${this._texteSauve===null?C:x`<div class="texte-sauve">
            <span class="etiquette-champ">${O.fiche.votreTexte}</span>
            <textarea class="champ" readonly rows="3" .value=${this._texteSauve}></textarea>
          </div>`}
      ${this._erreur(`description`)}
    </div>`}_champEtiquettes(){let e=this._b,t=this._aria(`etiquettes`),n=mn(this.ctx.etat).filter(t=>!e.etiquettes.includes(t));return x`<div class="champ-fiche">
      <label for="kf-fiche-etiquette" class="etiquette-champ">${O.fiche.etiquettes}</label>
      <div class="groupe-puces etiquettes">
        ${e.etiquettes.map(e=>x`<span class="puce-etiquette"
            >${e}<button
              type="button"
              class="retirer"
              aria-label=${O.fiche.retirerEtiquette(e)}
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
          placeholder=${O.fiche.nouvelleEtiquette}
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??C}
          .value=${K(this._saisieEtiquette)}
          @input=${e=>{let t=e.target.value;t.includes(`,`)?(this._saisieEtiquette=t,this._ajouterEtiquettes()):this._saisieEtiquette=t}}
          @keydown=${e=>{e.key===`Enter`&&(e.preventDefault(),this._ajouterEtiquettes())}}
        />
        <datalist id="kf-fiche-suggestions">
          ${n.map(e=>x`<option value=${e}></option>`)}
        </datalist>
        <button type="button" class="bouton petit" @click=${()=>this._ajouterEtiquettes()}>
          ${O.fiche.ajouterEtiquette}
        </button>
      </div>
      ${this._erreur(`etiquettes`)}
    </div>`}_repeter(){let e=this._regle,t=this._regleOrigine,n=this.api;return x`<kf-repeter
      .ctx=${this.ctx}
      .brouillon=${e}
      .situation=${this._situation}
      .erreurs=${this._erreursRepeter}
      .desactive=${this._repeterDesactive()}
      .recurrenceId=${t?.id??null}
      .proposerRecalcul=${!!(t&&Fn(t,e)&&this.ticket?.statut!==`fait`)}
      .recalculer=${this._recalculer}
      .apercu=${e=>n?n.apercuRecurrence(e):Promise.reject(/* @__PURE__ */ Error(`api absente`))}
      .surChanger=${e=>this._changerRegle(e)}
      .surRecalculer=${e=>this._recalculer=e}
    ></kf-repeter>`}_historiqueRecurrente(e){let t=O.recurrence,{etat:n}=this.ctx,r=this._origine,i=e.cree_par?n.membres.get(e.cree_par)?.prenom??null:null,a=this._apercuRegle,o=[t.historique(i,Pt(e.cree_le))];a?.nb_faites!==null&&a?.nb_faites!==void 0&&o.push(t.dejaFaite(a.nb_faites)),r.occurrence&&o.push(t.carteNumero(r.occurrence));let s=this._regleEditee??e,c=a?.carte_ouverte===r.id;if(!s.active)o.push(s.terminee_le?t.termineeLe(Pt(s.terminee_le)):t.arretee);else if(c&&a?.prochaines[0]){let e=a.prochaines[0];o.push(t.prochaine(B(e.date),Qn(e,n)))}else c&&a?.terminee&&o.push(t.derniereFois);return x`<p class="historique historique-recurrente">${o.join(` · `)}</p>`}_historique(){let e=this._origine;if(!e)return C;if(this._regleOrigine)return this._historiqueRecurrente(this._regleOrigine);let t=e.cree_par?this.ctx.etat.membres.get(e.cree_par)?.prenom??null:null;return x`<p class="historique">
      ${O.fiche.historique(t,Ft(e.cree_le),Ft(e.maj_le),!!e.cree_par_systeme)}
    </p>`}_bandeaux(){let e=[];return this._disparu?e.push(x`<div class="bandeau erreur" role="alert">${O.fiche.disparu}</div>`):this._conflit&&e.push(x`<div class="bandeau alerte conflit-fiche" role="alert">
        <span
          >${O.fiche.modifieAilleurs}
          ${this._conflit===`refus`?x`<strong>${O.fiche.nonEnregistre}</strong>`:C}</span
        >
        <button type="button" class="bouton primaire" @click=${()=>this._recharger()}>
          ${O.fiche.recharger}
        </button>
      </div>`),this._global&&e.push(x`<div class="bandeau erreur erreur-globale" role="alert" tabindex="-1">
        <strong>${this._global.titre}</strong> ${this._global.texte}
      </div>`),e}_pied(){let e=this._confirmation;if(e){let t=O.fiche.confirmer,n=O.recurrence,r=e===`supprimer`||e===`archiver`?this._suivanteEnClair():null,[i,a]=e===`ecarter`?[t.ecarter,t.boutonEcarter]:e===`archiver`?[r?n.confirmerArchiver(r):t.archiver,t.boutonArchiver]:e===`abandonner`?[t.abandonner,t.boutonAbandonner]:e===`arreter`?[n.confirmerArreter,n.boutonArreter]:[r?n.confirmerSupprimer(r):t.supprimer,t.boutonSupprimer];return x`<div class="fiche-pied">
        <kf-confirmation-inline
          .texte=${i}
          .libelle=${a}
          .danger=${e===`supprimer`||e===`abandonner`||e===`arreter`}
          .occupe=${this._envoi}
          .surConfirmer=${()=>e===`abandonner`?this.surFermer():void this._confirmer()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation-inline>
      </div>`}let t=this.demande.mode===`edition`&&!this.simplifie,n=t&&this._origine?.statut===`idee`,r=this._envoi||!this.ctx.actif,i=this._disparu;return x`<div class="fiche-pied">
      ${t&&!i?this._piedRecurrence(r):C}
      ${t&&!i?x`<button
              type="button"
              class="bouton texte-erreur"
              ?disabled=${r}
              @click=${()=>this._confirmation=`supprimer`}
            >
              ${O.fiche.supprimer}
            </button>
            ${n?x`<button
                  type="button"
                  class="bouton"
                  ?disabled=${r}
                  @click=${()=>this._confirmation=`ecarter`}
                >
                  ${O.fiche.ecarter}
                </button>`:x`<button
                  type="button"
                  class="bouton"
                  ?disabled=${r}
                  @click=${()=>this._confirmation=`archiver`}
                >
                  ${O.fiche.archiver}
                </button>`}`:C}
      <span class="espace"></span>
      <button type="button" class="bouton annuler" @click=${this._fermer}>
        ${i?O.actions.fermer:O.fiche.annuler}
      </button>
      ${n&&!i?x`<button type="button" class="bouton succes" ?disabled=${r} @click=${()=>void this._valider()}>
            ${O.fiche.valider}
          </button>`:C}
      ${i?C:x`<button type="submit" class="bouton primaire enregistrer" ?disabled=${r}>
            ${this._envoi?O.fiche.envoi:O.fiche.enregistrer}
          </button>`}
    </div>`}_piedRecurrence(e){let t=this._regleEditee;if(!this._regleOrigine||!t)return C;let n=O.recurrence;return t.active?x`<button
        type="button"
        class="bouton texte-erreur arreter-repetition"
        ?disabled=${e}
        @click=${()=>this._confirmation=`arreter`}
      >
        ${q}${n.arreter}
      </button>`:t.terminee_le?x`<span class="mention repetition-terminee"
        >${n.termineeLe(Pt(t.terminee_le))}</span
      >`:x`<button
      type="button"
      class="bouton reprendre-repetition"
      ?disabled=${e}
      @click=${()=>void this._activerRegle(!0)}
    >
      ${q}${n.reprendre}
    </button>`}_champColonne(e){let t=this._b;return x`${this._radios(`kf-fiche-lbl-colonne`,O.fiche.colonne,L,t.statut,e=>x`<span class="pastille" style=${I({background:V[e]})}></span
        >${O.colonnes[e]}`,e=>this._maj({statut:e}),`colonne`,e)}${e?x`<span class="aide colonne-fixee">${O.recurrence.colonneFixee}</span>`:C}`}_champPriorite(){return this._radios(`kf-fiche-lbl-priorite`,O.fiche.priorite,vi,this._b.priorite,e=>O.apercu.priorites[e],e=>this._maj({priorite:e}),`priorite`)}_selecteurPicto(){return x`<kf-selecteur-picto
      .valeur=${this._b.picto}
      .origine=${this._origine?.picto??null}
      .ouvert=${this.ouvrirIcones}
      .erreur=${this._erreurs.picto??``}
      .surChoisir=${e=>this._maj({picto:e})}
    ></kf-selecteur-picto>`}_corpsComplet(){if(this._regleOrigine)return this._corpsRecurrente();let e=this._b,t=this.demande.mode===`creation`&&this._repete;return x`${this._champTitre()} ${this._champColonne(t)}
    ${e.statut===`en_attente`?this._champAttente():C}
    ${t?C:this._champAssignes()}
    <div class="rang-fiche ${t?``:`trois`}">
      ${this._champProjet(!1)} ${t?C:this._champEcheance()}
      ${this._champPriorite()}
    </div>
    <div class="champ-fiche bloc-nature">${this._champNature()}</div>
    ${this._selecteurPicto()} ${this._repeter()} ${this._champDescription()} ${this._champEtiquettes()}
    ${this.demande.mode===`edition`?this._historique():C}`}_corpsRecurrente(){let e=this._b,t=O.recurrence;return x`${this._champTitre()} ${this._selecteurPicto()}
      <div class="rang-fiche">${this._champProjet(!1)} ${this._champPriorite()}</div>
      <div class="champ-fiche bloc-nature">${this._champNature()}</div>
      ${this._champDescription()} ${this._champEtiquettes()}
      <fieldset class="champ-fiche cette-carte">
        <legend class="etiquette-champ">${t.cetteCarte}</legend>
        ${this._champColonne(!1)} ${e.statut===`en_attente`?this._champAttente():C}
        ${this._champEcheance()} ${this._champAssignes(t.cetteFois)}
      </fieldset>
      ${this._repeter()} ${this._historique()}`}_corpsSimplifie(){let e=this.ctx.etat.reglages.enfants_creent_directement;return x`${this._champTitre()} ${this._champProjet(!1)}
      <kf-selecteur-picto
        .valeur=${this._b.picto}
        .ouvert=${this.ouvrirIcones}
        .erreur=${this._erreurs.picto??``}
        .surChoisir=${e=>this._maj({picto:e})}
      ></kf-selecteur-picto>
      ${e?x`<div class="champ-fiche">
            <span id="kf-fiche-lbl-choix" class="etiquette-champ">${O.fiche.choixIdee}</span>
            <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-fiche-lbl-choix">
              ${[`idee`,`moi`].map(e=>x`<button
                  type="button"
                  role="radio"
                  data-valeur=${e}
                  aria-checked=${this._choixIdee===e?`true`:`false`}
                  @click=${()=>this._choixIdee=e}
                >
                  ${e===`idee`?O.fiche.cestUneIdee:O.fiche.jeMenOccupe}
                </button>`)}
            </div>
          </div>`:C}`}_titreFiche(){return this.simplifie?this.ctx.etat.reglages.enfants_creent_directement&&this.demande.mode===`creation`&&this.demande.statut===`a_faire`?O.creation.nouveauTicket:O.creation.jaiUneIdee:this.demande.mode===`creation`?O.creation.nouveauTicket:this._regleOrigine?O.recurrence.ticketRecurrent:O.fiche.titreFiche}render(){if(!this._brouillon)return C;let e=this.ctx.etat.projets.get(this._b.projet);return x`<dialog
      class=${[`fiche`,this.ctx.etroit?`plein-ecran`:``,this.simplifie?`simplifiee`:``].filter(Boolean).join(` `)}
      aria-labelledby="kf-fiche-titre"
      @cancel=${this._surAnnulation}
      @click=${e=>U(e)&&!this._confirmation&&this._fermerSiRienAPerdre()}
    >
      <form class="fiche-form" novalidate @submit=${e=>void this._enregistrer(e)}>
        <div class="fiche-tete">
          <span class="projet-fiche"
            ><span class="pastille" style=${I({background:H(e?.couleur)})}></span
            >${e?.nom??``}</span
          >
          <h2 id="kf-fiche-titre" class=${this._regleOrigine?`titre-recurrent`:``}>
            ${e?`· `:``}${this._regleOrigine?q:C}${this._titreFiche()}
          </h2>
          <button type="button" class="bouton-icone fermer" aria-label=${O.fiche.fermer} @click=${this._fermer}>
            ${yi}
          </button>
        </div>
        ${this._succes?x`<div class="fiche-corps"><p class="succes-idee" role="status">${this._succes}</p></div>`:x`<div class="fiche-corps">
                ${this._bandeaux()} ${this.simplifie?this._corpsSimplifie():this._corpsComplet()}
              </div>
              ${this._pied()}`}
      </form>
    </dialog>`}});var bi=`kanban_familial_vues`,xi=1e4,Si=Symbol(`expiration`),Ci=[`globale`,`projet`,`personne`],wi=[`aucun`,`projet`,`personne`],Ti=e=>e===null||Array.isArray(e)&&e.every(e=>typeof e==`string`);function Ei(e){if(!e||typeof e!=`object`)return null;let t=e;return typeof t.id!=`string`||!t.id||typeof t.nom!=`string`||t.nom.trim().length===0||t.nom.length>40||!Ci.includes(t.type)||!wi.includes(t.regroupement)||!Ti(t.projets)||!Ti(t.membres)||t.groupe!==null&&typeof t.groupe!=`string`||typeof t.epinglee!=`boolean`?null:{id:t.id,nom:t.nom,type:t.type,projets:t.projets,membres:t.membres,groupe:t.groupe,regroupement:t.regroupement,epinglee:t.epinglee}}function Di(e){if(!e||typeof e!=`object`)return[];let t=e;if(t.version!==1||!Array.isArray(t.vues))return[];let n=[];for(let e of t.vues){let t=Ei(e);if(t&&!n.some(e=>e.id===t.id)&&n.push(t),n.length>=20)break}return n}function Oi(e){return{version:1,vues:[...e]}}function ki(e,t){if(t.length>=20)return O.vues.tropDeVues;let n=e.trim();return n?n.length>40?O.vues.nomLong:null:O.vues.nomVide}function Ai(){try{if(typeof crypto<`u`&&typeof crypto.randomUUID==`function`)return crypto.randomUUID()}catch{}return`vue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}function ji(e,t){return{id:Ai(),nom:e.trim(),type:t.type,projets:t.projets?[...t.projets]:null,membres:t.membres?[...t.membres]:null,groupe:t.groupe,regroupement:t.regroupement,epinglee:!1}}function Mi(e,t){return!e.membres?.some(e=>t.membres.get(e)?.archive)&&!(e.groupe&&t.groupes.get(e.groupe)?.archive)}function Ni(e,t){let n=e.projets?.filter(e=>t.projets.has(e))??null,r=e.membres?.filter(e=>t.membres.has(e))??null,i=e.groupe&&t.groupes.has(e.groupe)?e.groupe:null;return{type:e.type,projets:n&&n.length?n:null,membres:r&&r.length?r:null,groupe:i,regroupement:e.regroupement,recherche:``}}var Pi=class{connexion;stockageLocal;horloge;delai;_local=!1;_charge=!1;constructor(e,t,n=Le,r=xi){this.connexion=e,this.stockageLocal=t,this.horloge=n,this.delai=r}get local(){return this._local}get charge(){return this._charge}async charger(){if(this.connexion){let e=null;try{let t=new Promise(t=>{e=this.horloge.setTimeout(()=>t(Si),this.delai)}),n=await Promise.race([this.connexion.sendMessagePromise({type:`frontend/get_user_data`,key:bi}),t]);return n===Si?(console.warn(`Kanban familial : vues non lues (délai dépassé)`),null):(this._local=!1,this._charge=!0,Di(n?.value))}catch(e){if(k(e)!==`unknown_command`)return console.warn(`Kanban familial : vues non lues`,e),null;console.warn(`Kanban familial : vues lues dans localStorage`,e)}finally{e!==null&&this.horloge.clearTimeout(e)}}return this._local=!0,this._charge=!0,this._chargerLocal()}async enregistrer(e){if(!this._charge)return!1;let t=Oi(e);if(!this._local&&this.connexion)try{return await this.connexion.sendMessagePromise({type:`frontend/set_user_data`,key:bi,value:t}),!0}catch(e){return console.warn(`Kanban familial : vues non enregistrées`,e),!1}try{return this.stockageLocal?(this.stockageLocal.setItem(bi,JSON.stringify(t)),!0):!1}catch{return!1}}_chargerLocal(){try{let e=this.stockageLocal?.getItem(bi);return e?Di(JSON.parse(e)):[]}catch{return[]}}};P(`kf-menu-vues`,class extends F{static properties={vues:{attribute:!1},_nom:{state:!0},_erreur:{state:!0}};surEnregistrer=async()=>null;surOuvrir=()=>void 0;surEpingler=async()=>null;surSupprimer=async()=>null;surFermer=()=>void 0;constructor(){super(),this.vues=[],this._nom=``,this._erreur=``}firstUpdated(){ar(this.querySelector(`dialog`)),this.querySelector(`input[name=nom]`)?.focus()}_fermer=e=>{e?.preventDefault(),this.surFermer()};async _enregistrer(e){e.preventDefault();let t=await this.surEnregistrer(this._nom);this._erreur=t??``,t||(this._nom=``)}async _agir(e,t){let n=await e(t);this._erreur=n??``}render(){return x`<dialog
      aria-labelledby="kf-titre-vues"
      @cancel=${this._fermer}
      @click=${e=>U(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-vues">${O.vues.menu}</h2>
        <form @submit=${this._enregistrer} style="display:flex;flex-direction:column;gap:8px">
          <label>
            ${O.vues.enregistrer}
            <input
              name="nom"
              type="text"
              maxlength=${50}
              placeholder=${O.vues.nom}
              aria-label=${O.vues.nom}
              .value=${this._nom}
              @input=${e=>this._nom=e.target.value}
            />
          </label>
          ${this._erreur?x`<span class="erreur" role="alert">${this._erreur}</span>`:C}
          <div class="boutons">
            <button type="submit" class="bouton primaire">${O.vues.valider}</button>
          </div>
        </form>
        ${this.vues.length===0?x`<p class="mention">${O.vues.aucune}</p>`:x`<ul class="liste-vues-enregistrees">
              ${this.vues.map(e=>x`<li data-vue=${e.id}>
                  <span class="nom">${e.nom}</span>
                  <button type="button" class="bouton petit ouvrir" @click=${()=>this.surOuvrir(e.id)}>
                    ${O.vues.ouvrir}
                  </button>
                  <button type="button" class="bouton petit epingler" @click=${()=>this._agir(this.surEpingler,e.id)}>
                    ${e.epinglee?O.vues.desepingler:O.vues.epingler}
                  </button>
                  <button type="button" class="bouton petit supprimer" @click=${()=>this._agir(this.surSupprimer,e.id)}>
                    ${O.vues.supprimer}
                  </button>
                </li>`)}
            </ul>`}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${O.vues.fermer}</button>
        </div>
      </div>
    </dialog>`}});function Fi(e,t){if(e.nature!==`coup_de_main`)return!1;let n=e=>t.membres.get(e)?.role===`enfant`;return!!(e.assignes.some(n)||e.groupe&&t.groupes.get(e.groupe)?.membres.some(n))}var Ii=x`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="2" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
  <rect x="7" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
</svg>`,Li=x`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="1.5" y="2.5" width="9" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="none"></rect>
  <path d="M1.5 5h9M4 1v3M8 1v3" stroke="currentColor" stroke-width="1.3"></path>
</svg>`,Ri=x`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <path d="M6 1l5 9H1z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"></path>
  <path d="M6 5v2.2M6 8.6v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path>
</svg>`,zi=x`<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;P(`kf-carte`,class extends F{static properties={ctx:{attribute:!1},ticket:{attribute:!1},couloir:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean},prendre:{type:Boolean},fixe:{type:Boolean}};constructor(){super(),this.couloir=``,this.membreCouloir=null,this.perso=!1,this.prendre=!1,this.fixe=!1}_action(e,t){t.stopPropagation(),this.ctx.action({type:e,ticketId:this.ticket.id})}_ouvrir(){this.ctx.action({type:`apercu`,ticketId:this.ticket.id})}_surClic(e){e.target.closest(`button`)||this.querySelector(`[data-glisser]`)||this._ouvrir()}_surTouche(e){e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),this._ouvrir())}_avatars(){let{etat:e}=this.ctx,t=this.ticket;if(t.assignes.length===0)return t.groupe?x`<span class="groupe-a-prendre">${e.groupes.get(t.groupe)?.nom??t.groupe} · ${O.carte.aPrendre}</span>`:C;let n=t.assignes.slice(0,3),r=t.assignes.length-n.length,i=t.assignes.map(t=>e.membres.get(t)?.prenom??`?`).join(`, `);return x`<span class="avatars" title=${i}>
      ${n.map(t=>{let n=e.membres.get(t);return n?x`<kf-avatar .membre=${n} .taille=${28}></kf-avatar>`:C})}
      ${r>0?x`<span class="plus">${O.carte.plus(r)}</span>`:C}
      <span class="visuellement-cache">${i}</span>
    </span>`}_picto(){let e=this.ticket,t=Gt(e.picto);if(t===`emoji`)return x`<span class="picto" aria-hidden="true">${e.picto}</span>`;if(t===`mdi`&&e.picto)return x`<kf-icone class="picto" .icone=${e.picto} .repli=${e.picto.slice(4)}></kf-icone>`;let n=this.ctx.etat.projets.get(e.projet);return n?x`<kf-icone class="picto picto-projet" .icone=${n.icone}></kf-icone>`:C}_echeance(){let e=this.ticket,{maintenant:t}=this.ctx;if(e.statut===`fait`)return e.fait_le?x`<span class="echeance">${O.carte.faitLe(Pt(e.fait_le))}</span>`:C;if(!e.echeance)return C;if(kt(e,t)){let t=`${Nt(e.echeance.date)}${e.echeance.heure?` à ${e.echeance.heure}`:``}`;return x`<span class="echeance en-retard">${Ri}${O.carte.enRetard} · ${t}</span>`}return x`<span class="echeance">${Li}${Lt(e.echeance,t)}</span>`}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r,glisse:i}=this.ctx,a=this.ticket,o=e.projets.get(a.projet),s=r.has(a.id),c=!this.fixe&&n&&!s&&!i&&R(t,a,a.statut),l=a.statut===`idee`,u=[`carte`,l?`idee`:``,a.statut===`fait`?`faite`:``,s?`envoi`:``,i?.ticketId===a.id?`source`:``].filter(Boolean).join(` `),d=a.cree_par?e.membres.get(a.cree_par):void 0,f=this.membreCouloir===null?[]:a.assignes.filter(e=>e!==this.membreCouloir).map(t=>e.membres.get(t)?.prenom).filter(e=>!!e),p=!n||s,m=t.ecranPartage,h=l&&gt(t,a),ee=this.perso&&ht(t,a),te=this.prendre&&mt(t,a,e),ne=l&&a.assignes.length===0?C:this._avatars(),g=this._echeance(),re=a.recurrence_id?x`<span
          class="recurrent"
          role="img"
          aria-label=${O.recurrence.ticketRecurrent}
          title=${O.recurrence.ticketRecurrent}
          >${zi}</span
        >`:C,ie=ne===C&&g===C&&re===C?null:x`${ne} ${re}${g}`;return x`<article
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
        <span class="pastille" style=${I({background:H(o?.couleur)})}></span>
        ${o?.nom??O.carte.projetInconnu}
        ${a.priorite===`haute`?x`<span class="prioritaire">${O.carte.prioritaire}</span>`:C}
      </span>
      <span class="ligne-titre-carte"
        >${this._picto()}<span class="titre">${a.titre}</span>${Fi(a,e)?x`<span class="etoile" role="img" aria-label=${O.natures.etoile} title=${O.natures.etoileTitre}
              >★</span
            >`:C}</span
      >
      ${a.statut===`en_attente`&&a.attente?x`<span class="attente"
            >${Ii}<span
              >${a.attente.motif}${a.attente.relance_le&&!Rt(a,this.ctx.maintenant)?` · ${O.carte.relance(Nt(a.attente.relance_le))}`:``}</span
            ></span
          >`:C}
      ${a.attente?.relance_le&&Rt(a,this.ctx.maintenant)?x`<span class="relance-echue">${O.carte.aRelancer(Nt(a.attente.relance_le))}</span>`:C}
      ${l?x`<span class="mention">
            ${d?x`<kf-avatar .membre=${d} .taille=${24}></kf-avatar>
                  ${O.carte.proposeePar(d.prenom)}`:O.carte.ideeProposee}
          </span>`:C}
      ${ie?x`<span class="pied">${ie}</span>`:C}
      ${f.length?x`<span class="mention">${O.carte.avec(f.join(`, `))}</span>`:C}
      ${h||ee||te?x`<span class="actions-carte">
            ${h?x`<button
                    type="button"
                    class="bouton succes petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`valider`,e)}
                  >
                    ${O.actions.valider}
                  </button>
                  <button
                    type="button"
                    class="bouton petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`ecarter`,e)}
                  >
                    ${O.actions.ecarter}
                  </button>`:C}
            ${ee?x`<button
                  type="button"
                  class="bouton petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`rendre`,e)}
                >
                  ${m?O.actions.rendreEcran:O.actions.rendre}
                </button>`:C}
            ${te?x`<button
                  type="button"
                  class="bouton primaire petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`prendre`,e)}
                >
                  ${m?O.actions.prendreEcran:O.actions.prendre}
                </button>`:C}
          </span>`:C}
    </article>`}}),P(`kf-a-prendre`,class extends F{static properties={ctx:{attribute:!1},groupe:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.tickets=[]}render(){let e=O.personne.aPrendre(this.groupe.nom);return x`<section class="bloc" aria-label=${e}>
      <div>
        <h2>${e}</h2>
        <span class="aide">${O.personne.aPrendreAide}</span>
      </div>
      <div class="liste">
        ${N(this.tickets,e=>e.id,e=>x`<kf-carte
            .ctx=${this.ctx}
            .ticket=${e}
            .couloir=${`prendre:${this.groupe.id}`}
            .prendre=${!0}
            .fixe=${!0}
          ></kf-carte>`)}
      </div>
    </section>`}}),P(`kf-a-valider`,class extends F{static properties={ctx:{attribute:!1},idees:{attribute:!1}};constructor(){super(),this.idees=[]}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=J(this.idees);return x`<section class="bloc a-valider" aria-labelledby="kf-titre-a-valider">
      <div class="tete-colonne">
        <h2 id="kf-titre-a-valider">${O.personne.aValider}</h2>
        <span class="nombre">${i.length}</span>
      </div>
      ${i.length===0?x`<span class="aide">${O.personne.rienAValider}</span>`:C}
      ${N(i,e=>e.id,i=>{let a=i.cree_par?e.membres.get(i.cree_par):void 0,o=!n||r.has(i.id)||!gt(t,i);return x`<div class="ligne-valider" data-ticket=${i.id}>
            <kf-avatar .membre=${a} .taille=${36}></kf-avatar>
            <button
              type="button"
              class="texte"
              style="border:0;background:none;padding:0;text-align:left"
              @click=${()=>this.ctx.action({type:`apercu`,ticketId:i.id})}
            >
              <span class="genre"
                >${a?O.personne.ideeDe(a.prenom):O.carte.ideeProposee}</span
              >
              <span>${i.titre}</span>
            </button>
            <span class="actions-valider">
            <button
              type="button"
              class="bouton succes petit"
              ?disabled=${o}
              @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id})}
            >
              ${O.actions.valider}
            </button>
            <button
              type="button"
              class="bouton petit"
              ?disabled=${o}
              @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
            >
              ${O.actions.ecarter}
            </button>
            </span>
          </div>`})}
    </section>`}});function Bi(e,t){if(!xt(e.acteur,e.etat,[t]).length)return C;let n=e.acteur.profil===`parent`?O.creation.plusColonne(O.colonnes[t]):t===`idee`?O.creation.ideeColonne:O.creation.plusColonne(O.colonnes[t]);return x`<button
    type="button"
    class="bouton-plus"
    data-creer=${t}
    aria-label=${n}
    title=${n}
    ?disabled=${!e.actif}
    @click=${()=>e.action({type:`creer`,statut:t})}
  >
    +
  </button>`}P(`kf-colonne`,class extends F{static properties={ctx:{attribute:!1},statut:{type:String},tickets:{attribute:!1},zone:{type:String},couloir:{type:String},cellule:{type:Boolean},indication:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean}};constructor(){super(),this.tickets=[],this.zone=``,this.couloir=``,this.cellule=!1,this.indication=``,this.membreCouloir=null,this.perso=!1}render(){let{ctx:e,statut:t,tickets:n}=this,r=e.glisse,i=!!r?.zonesInterdites.has(this.zone),a=r?.cible?.zoneId===this.zone,o=null,s=!1;if(a&&r?.cible){let e=n.filter(e=>e.id!==r.ticketId);r.cible.index>=e.length?s=!0:o=e[r.cible.index].id}let c=O.colonnes[t],l=t===`en_cours`&&e.actif&&dt(e.acteur,e.etat);return x`<section
      class=${[`colonne`,this.cellule?`cellule`:``,i?`interdite`:``,a?`survolee`:``].filter(Boolean).join(` `)}
      aria-label=${c}
      data-zone=${this.zone}
      data-statut=${t}
      data-couloir=${this.couloir}
      data-defile
    >
      ${this.cellule?C:x`<div class="tete-colonne">
            <span
              class="pastille grande"
              style=${I({background:V[t]})}
            ></span>
            <h2>${c}</h2>
            <span class="nombre">${n.length}</span>
            ${this.indication?x`<span class="indication">${this.indication}</span>`:C}
            ${Bi(e,t)}
          </div>`}
      ${l?x`<span class="message-limite" role="note"
            >${O.erreurs.limiteMessage(e.etat.reglages.limite_en_cours)}</span
          >`:C}
      ${N(n,e=>`${this.couloir}:${e.id}`,t=>x`${o===t.id?x`<div class="emplacement" aria-hidden="true"></div>`:C}
          <kf-carte
            .ctx=${e}
            .ticket=${t}
            .couloir=${this.couloir}
            .membreCouloir=${this.membreCouloir}
            .perso=${this.perso}
          ></kf-carte>`)}
      ${s?x`<div class="emplacement" aria-hidden="true"></div>`:C}
    </section>`}});function Vi(e,t){return t===`idee`?O.indications.idee:t===`fait`&&e.etat.reglages.archiver_fait?O.indicationFait(e.etat.reglages.archiver_fait_apres_jours):``}P(`kf-tableau`,class extends F{static properties={ctx:{attribute:!1},tickets:{attribute:!1},couloirs:{attribute:!1},statuts:{attribute:!1}};constructor(){super(),this.tickets=[],this.couloirs=null,this.statuts=L}_teteCouloir(e){if(e.type===`membre`&&e.membre){let t=e.membre?Yr(this.ctx.etat,e.membre.id):null;return x`<div class="tete-couloir" role="rowheader">
        <span class="nom"><kf-avatar .membre=${e.membre} .taille=${32}></kf-avatar>${e.titre}</span>
        ${t?x`<span class="badge-en-cours ${t.atteint?`atteint`:``}"
              >${O.personne.enCours(t.n,t.limite)}</span
            >`:C}
      </div>`}return e.type===`groupe`?x`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><kf-avatar .pointille=${!0} .texte=${fr(e.groupe?.nom??`?`)} .taille=${32}></kf-avatar
          >${e.titre}</span
        >
      </div>`:e.type===`projet`&&e.projet?x`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><span class="pastille grande" style=${I({background:H(e.projet.couleur)})}></span
          >${e.titre}</span
        >
        ${e.archive?x`<span class="mention">${O.carte.archive}</span>`:C}
      </div>`:x`<div class="tete-couloir" role="rowheader"><span class="nom">${e.titre}</span></div>`}_colonnes(){let e=Ur(this.tickets);return x`<div class="defile-horizontal" data-defile>
      <div class="grille" style=${I({gridTemplateColumns:`repeat(${this.statuts.length}, minmax(180px, 1fr))`})}>
        ${this.statuts.map(t=>x`<kf-colonne
            .ctx=${this.ctx}
            .statut=${t}
            .tickets=${e[t]}
            .zone=${`:${t}`}
            .couloir=${``}
            .indication=${Vi(this.ctx,t)}
          ></kf-colonne>`)}
      </div>
    </div>`}render(){if(!this.couloirs)return this._colonnes();let e=Ur([...new Map(this.couloirs.flatMap(e=>e.tickets.map(e=>[e.id,e]))).values()]),t=this.ctx.acteur;return x`<div class="defile-horizontal" data-defile>
      <div
        class="couloirs"
        role="table"
        aria-label=${O.filtres.couloirs}
        style=${I({gridTemplateColumns:`130px repeat(${this.statuts.length}, minmax(150px, 1fr))`})}
      >
        <div class="tete-colonnes" role="row">
          <span role="columnheader"></span>
          ${this.statuts.map(t=>x`<span role="columnheader"
              ><span class="pastille grande" style=${I({background:V[t]})}></span
              >${O.colonnes[t]}<span class="nombre">${e[t].length}</span>${Bi(this.ctx,t)}</span
            >`)}
        </div>
        ${N(this.couloirs,e=>e.cle,e=>{let n=Ur(e.tickets),r=e.type===`membre`?e.membre?.id??null:null;return x`<div class="couloir" role="row" aria-label=${e.titre}>
              ${this._teteCouloir(e)}
              ${this.statuts.map(i=>x`<kf-colonne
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
    </div>`}});function Hi(e,t){let{etat:n,acteur:r}=e,i=ti(n),a=i.map(e=>e.id),o=Ir(t,r),s=t.groupe===null?t.membres:null,c=t=>e.action({type:`vue`,vue:t});return x`<div class="filtres" role="group" aria-label=${O.filtres.afficher}>
    <span class="etiquette-filtre">${O.filtres.afficher}</span>
    <div class="groupe-puces">
      ${r.membreId?x`<button
            type="button"
            class="puce"
            aria-pressed=${o?`true`:`false`}
            @click=${()=>c(Pr(r.membreId))}
          >
            ${O.vues.mesTaches}
          </button>`:C}
      ${ri(n).map(e=>x`<button
          type="button"
          class="puce"
          aria-pressed=${t.groupe===e.id?`true`:`false`}
          @click=${()=>c(Fr(e.id))}
        >
          ${e.nom}
        </button>`)}
      <span class="separateur"></span>
      ${i.map(e=>x`<button
          type="button"
          class="puce"
          aria-pressed=${!o&&s?.includes(e.id)?`true`:`false`}
          @click=${()=>{let n=ii(o?[]:s??[],e.id,a);c({...t,groupe:null,membres:n??a})}}
        >
          <kf-avatar .membre=${e} .taille=${28}></kf-avatar>${e.prenom}
        </button>`)}
    </div>
    <span class="compteur">${O.filtres.tousLesProjets}</span>
  </div>`}P(`kf-vue-personne`,class extends F{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.visibles=[],this.tickets=[]}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r}=e,i=Ir(t,r),a=Y(t,n)??[...n.membres.keys()],o=Kr(this.tickets,n,{membres:a,garderVides:!0,complets:!1}),s=this.visibles.filter(e=>e.statut===`idee`);return x`${Hi(e,t)}
      ${i&&r.membreId?x`<div class="titre-mes-taches">
            <h2>${O.vues.mesTaches}</h2>
            <span class="mention">${Xr(this.visibles,r.membreId)}</span>
          </div>`:C}
      ${i&&r.profil===`parent`?x`<kf-a-valider .ctx=${e} .idees=${s}></kf-a-valider>`:C}
      ${Jr(n,t,this.visibles).map(t=>x`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`)}
      <kf-tableau .ctx=${e} .tickets=${this.tickets} .couloirs=${o}></kf-tableau>`}});var Ui=x`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M4 3l9 5-9 5z" fill="currentColor"></path>
</svg>`,Wi=x`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 8.5l3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;function Gi(e){return e?L.filter(e=>e!==`idee`):[...L]}P(`kf-mobile`,class extends F{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1},onglet:{type:String}};constructor(){super(),this.visibles=[],this.tickets=[],this.onglet=`en_cours`}_boutonRapide(e){let{acteur:t,etat:n,actif:r,enEnvoi:i}=this.ctx;if(!t.membreId||!e.assignes.includes(t.membreId))return C;let a=!r||i.has(e.id);return e.statut===`a_faire`&&R(t,e,`en_cours`)&&!ft(t,e,`en_cours`,n)?x`<button
        type="button"
        class="bouton-rapide go"
        aria-label=${`${O.actions.goLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`en_cours`})}
      >
        ${Ui}${O.actions.go}
      </button>`:e.statut===`en_cours`&&R(t,e,`fait`)?x`<button
        type="button"
        class="bouton-rapide fini"
        aria-label=${`${O.actions.finiLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`fait`})}
      >
        ${Wi}${O.actions.fini}
      </button>`:C}_flottant(e){let{ctx:t}=this,n=xt(t.acteur,t.etat,L);if(!n.length)return C;let r=n.includes(e)?e:n[0];return x`<button
      type="button"
      class="bouton-flottant"
      data-creer=${r}
      aria-label=${t.acteur.profil===`parent`?O.creation.nouveauTicket:O.creation.jaiUneIdee}
      ?disabled=${!t.actif}
      @click=${()=>t.action({type:`creer`,statut:r})}
    >
      +
    </button>`}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r,glisse:i}=e,a=Ir(t,r),o=Gi(a),s=o.includes(this.onglet)?this.onglet:o[0],c=Ur(this.tickets),l=c[s],u=`mobile:${s}`,d=null,f=!1;if(i?.cible?.zoneId===u){let e=l.filter(e=>e.id!==i.ticketId);i.cible.index>=e.length?f=!0:d=e[i.cible.index].id}let p=this.visibles.filter(e=>e.statut===`idee`),m=t.projets?.[0]??null;return x`${t.type===`personne`&&!a?Hi(e,t):C}
      ${t.type===`projet`?x`<div class="onglets-projets" role="tablist" aria-label=${O.projet.onglets}>
            ${X(n).map(n=>x`<button
                type="button"
                role="tab"
                aria-selected=${n.id===m?`true`:`false`}
                @click=${()=>e.action({type:`vue`,vue:{...t,projets:[n.id]}})}
              >
                <span class="pastille" style=${I({background:H(n.couleur)})}></span>${n.nom}
                <span class="nombre-ouverts">${$r(this.visibles,n.id)}</span>
              </button>`)}
          </div>`:C}
      ${a&&r.profil===`parent`?x`<kf-a-valider .ctx=${e} .idees=${p}></kf-a-valider>`:C}
      ${t.type===`personne`?Jr(n,t,this.visibles).map(t=>x`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`):C}
      ${a&&r.membreId?x`<div class="titre-mes-taches">
            <h2>${O.vues.mesTaches}</h2>
            <span class="mention">${Xr(this.visibles,r.membreId)}</span>
          </div>`:C}
      <div class="onglets-colonnes" role="tablist" aria-label=${O.mobile.colonnes}>
        ${o.map(t=>{let n=`onglet:${t}`;return x`<button
            type="button"
            role="tab"
            class=${[i?.cible?.zoneId===n?`survolee`:``,i?.zonesInterdites.has(n)?`interdite`:``].join(` `)}
            aria-selected=${t===s?`true`:`false`}
            data-zone=${n}
            data-statut=${t}
            data-couloir=""
            data-onglet
            @click=${()=>e.action({type:`onglet-mobile`,statut:t})}
          >
            <span
              ><span class="pastille" style=${I({background:V[t]})}></span>
              ${O.colonnesCourtes[t]}</span
            >
            <span class="nombre">${c[t].length}</span>
          </button>`})}
      </div>
      <div
        class="liste-mobile"
        role="tabpanel"
        aria-label=${O.colonnes[s]}
        data-zone=${u}
        data-statut=${s}
        data-couloir=""
      >
        ${N(l,e=>e.id,t=>x`${d===t.id?x`<div class="emplacement" aria-hidden="true"></div>`:C}
            <div class="ligne-mobile">
              <kf-carte .ctx=${e} .ticket=${t} .perso=${!0}></kf-carte>
              ${this._boutonRapide(t)}
            </div>`)}
        ${f?x`<div class="emplacement" aria-hidden="true"></div>`:C}
        ${l.length===0?x`<div class="vide">${O.mobile.vide}</div>`:C}
      </div>
      ${this._flottant(s)}`}});var Ki=/^person\.[a-z0-9_]+$/;function qi(e){return Ki.test(e)}function Ji(e){return e?Object.entries(e).filter(([e])=>Ki.test(e)).map(([e,t])=>{let n=t?.attributes??{};return{entityId:e,nom:typeof n.friendly_name==`string`?n.friendly_name:e,utilisateurId:typeof n.user_id==`string`?n.user_id:null}}).sort((e,t)=>e.nom.localeCompare(t.nom,`fr`)):null}function Yi(e,t){let n=O.parametres.membres.raisons;return t.map(t=>{let r=null;return e&&t.id===e.utilisateur_id?r=null:t.raisons.includes(`inexistant`)?r=n.inexistant:t.ecran?r=n.ecran:t.actif?t.membre_id&&t.membre_id!==e?.id&&(r=n.lie):r=n.desactive,{id:t.id,nom:t.nom,raison:r}})}function Xi(e,t,n){if(!e?.utilisateurId)return null;let r=Yi(t,n).find(t=>t.id===e.utilisateurId);return r&&r.raison===null?r.id:null}function Zi(e,t){return e.assignes.includes(t)||e.pris_par===t||e.cree_par===t}function Qi(e,t){for(let n of e.tickets.values())if(Zi(n,t))return!0;return!1}function $i(e,t){for(let n of e.tickets.values())if(n.groupe===t)return!0;return!1}function ea(e,t){return J([...e.tickets.values()].filter(e=>e.statut!==`fait`&&e.assignes.includes(t)))}function ta(e,t){return J([...e.tickets.values()].filter(e=>e.statut!==`fait`&&e.groupe===t))}function na(e,t){if(!e)return null;for(let[n,r]of Object.entries(e))if(n.startsWith(`todo.`)&&r?.attributes?.projet_id===t)return n;return null}function ra(e,t){let n=0;for(let r of e.tickets.values())r.projet===t&&r.statut!==`fait`&&(n+=1);return n}var ia=[`#c2410c`,`#1d4ed8`,`#7e22ce`,`#be185d`,`#4f46e5`,`#b45309`,`#0891b2`,`#65a30d`];function aa(e,t){let n={};for(let r of Object.keys(t))JSON.stringify(t[r])!==JSON.stringify(e[r])&&(n[r]=t[r]);return n}function Z(e,t){let n=k(e);if(n===3)return{champs:{},global:`${O.erreurs.connexionPerdue} : ${O.erreurs.actionPerdue}`};let r=Ve(e)??O.erreurs.inattendue,i={};if(n===`invalid_format`)for(let n of Be(e)){let e=n.replace(/\[\d+\]/g,``).split(`.`)[0];t.includes(e)&&(i[e]??=r)}return{champs:i,global:Object.keys(i).length?null:r}}function oa(e){if(!e?.length)return C;let t=O.parametres,n=e.length-5;return x`<div class="liste-ouverts">
    <span>${t.ouvertsAReassigner}</span>
    <ul>
      ${e.slice(0,5).map(e=>x`<li>${e}</li>`)}
      ${n>0?x`<li class="mention">${t.etAutres(n)}</li>`:C}
    </ul>
  </div>`}function Q(e,t){return t?x`<span class="erreur-champ" id=${e}>${t}</span>`:C}function sa(e,t,n,r){return x`<div class="champ-fiche">
    <span id=${e} class="etiquette-champ">${O.parametres.membres.couleur}</span>
    <div class="palette" role="radiogroup" aria-labelledby=${e}>
      ${ia.map(e=>x`<button
          type="button"
          role="radio"
          class="pastille-couleur"
          aria-checked=${e===t?`true`:`false`}
          aria-label=${e}
          style=${I({background:e})}
          @click=${()=>n(e)}
        ></button>`)}
      <input
        type="color"
        class="couleur-libre"
        aria-label=${O.parametres.membres.couleurLibre}
        .value=${t}
        @input=${e=>n(e.target.value)}
      />
    </div>
    ${Q(`${e}-erreur`,r)}
  </div>`}P(`kf-param-archives`,class extends F{static properties={ctx:{attribute:!1},_ouvert:{state:!0},_erreur:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._ouvert=!1,this._erreur=null,this._envoi=null}deplier(){this._ouvert=!0}async _reactiver(e,t,n){this._envoi=n,this._erreur=null;try{await this.appel(e,{...t,archive:!1})}catch(e){this._erreur=Z(e,[]).global}finally{this._envoi=null}}render(){let e=O.parametres.archives,{etat:t}=this.ctx,n=[...t.membres.values()].filter(e=>e.archive),r=[...t.groupes.values()].filter(e=>e.archive),i=n.length+r.length;if(!i)return C;let a=O.parametres.membres;return x`<section class="carte-param archives" aria-labelledby="kf-param-archives">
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
      ${this._ouvert?x`<div id="kf-param-archives-liste" class="liste-archives">
            <p class="aide">${e.aide}</p>
            ${this._erreur?x`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:C}
            ${n.length?x`<h3 class="sous-titre-param">${e.membres}</h3>
                  ${n.map(t=>x`<div class="ligne-param archive-grise" data-membre-archive=${t.id}>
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
                        ${O.parametres.reactiver}
                      </button>
                    </div>`)}`:C}
            ${r.length?x`<h3 class="sous-titre-param">${e.groupes}</h3>
                  ${r.map(t=>x`<div class="ligne-param archive-grise" data-groupe-archive=${t.id}>
                      <span class="nom-param">${t.nom}</span>
                      <button
                        type="button"
                        class="bouton petit reactiver"
                        aria-label=${e.reactiverNom(t.nom)}
                        ?disabled=${this._envoi!==null||!this.ctx.actif}
                        @click=${()=>void this._reactiver(`groupe/archiver`,{groupe_id:t.id},`groupe:${t.id}`)}
                      >
                        ${O.parametres.reactiver}
                      </button>
                    </div>`)}`:C}
          </div>`:C}
    </section>`}}),P(`kf-param-groupes`,class extends F{static properties={ctx:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_archivage:{state:!0},_refus:{state:!0},_ouverts:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,this._envoi=!1}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.groupes.get(e);this._edition=e,this._form=t?{nom:t.nom,membres:[...t.membres]}:{nom:``,membres:[]}}async _executer(e,t=null){this._envoi=!0,this._global=null,this._refus=null,this._ouverts=null;try{return await e(),!0}catch(e){let n=Z(e,[`nom`,`membres`]);return this._erreurs=n.champs,this._global=n.global,t&&k(e)===`conflict`&&(this._refus=t),!1}finally{this._envoi=!1}}demanderArchivage(e){this.ouvrir(e),this._archivage=!0}async _archiver(){let e=this._edition;e&&e!==`nouveau`&&(this._archivage=!1,await this._executer(()=>this.appel(`groupe/archiver`,{groupe_id:e,archive:!0}),`archiver`)?this.ouvrir(null):this._refus===`archiver`&&(this._ouverts=ta(this.ctx.etat,e).map(e=>e.titre)))}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;let r=t.nom.trim();if(!r){this._erreurs={nom:O.parametres.nomVide};return}let i;if(n===`nouveau`)i=await this._executer(()=>this.appel(`groupe/creer`,{nom:r,membres:t.membres}));else{let e=this.ctx.etat.groupes.get(n);if(!e)return;let a={};if(r!==e.nom&&(a.nom=r),e.regle_auto===null&&JSON.stringify(t.membres)!==JSON.stringify(e.membres)&&(a.membres=t.membres),!Object.keys(a).length){this.ouvrir(null);return}i=await this._executer(()=>this.appel(`groupe/modifier`,{groupe_id:n,...a}))}i&&this.ouvrir(null)}async _supprimer(){let e=this._edition;e&&(this._confirmation=!1,await this._executer(()=>this.appel(`groupe/supprimer`,{groupe_id:e}),`supprimer`)&&this.ouvrir(null))}_regle(e){let t=O.parametres.groupes.regles;return e.regle_auto?t[e.regle_auto]:t.libre}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return C;let n=O.parametres.groupes,r=t===`nouveau`?null:this.ctx.etat.groupes.get(t)??null,i=r?.regle_auto!=null;return x`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?x`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${oa(this._ouverts)}
            ${this._refus===`supprimer`&&r&&!i?x`<span class="aide">${n.refusAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${()=>this._archivage=!0}>
                    ${O.parametres.archiver}
                  </button>`:C}
          </div>`:C}
      ${i?x`<p class="aide">${n.parDefaut}</p>`:C}
      <div class="champ-fiche">
        <label for="kf-groupe-nom">${n.nom}</label>
        <input
          id="kf-groupe-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom?`true`:`false`}
          .value=${K(e.nom)}
          @input=${e=>this._form={...this._form,nom:e.target.value}}
        />
        ${Q(`kf-groupe-nom-erreur`,this._erreurs.nom)}
      </div>
      ${i?C:x`<fieldset class="champ-fiche cases">
            <legend class="etiquette-champ">${n.membres}</legend>
            ${ti(this.ctx.etat).map(t=>x`<label class="case-membre">
                <input
                  type="checkbox"
                  .checked=${e.membres.includes(t.id)}
                  @change=${e=>{let n=e.target.checked;this._form={...this._form,membres:n?[...this._form.membres,t.id]:this._form.membres.filter(e=>e!==t.id)}}}
                />
                <kf-avatar .membre=${t} .taille=${24}></kf-avatar>${t.prenom}
              </label>`)}
          </fieldset>`}
      ${r&&!i&&$i(this.ctx.etat,r.id)?x`<p class="aide">${n.refusAide}</p>`:C}
      ${this._archivage?x`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${n.confirmerArchivage(r?.nom??``)}
            .libelle=${O.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._archiver()}
            .surAnnuler=${()=>this._archivage=!1}
          ></kf-confirmation-inline>`:this._confirmation?x`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.nom??``)}
            .libelle=${O.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:x`<div class="boutons">
            ${r&&!i?x`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._confirmation=!0}>
                  ${O.parametres.supprimer}
                </button>
                <button type="button" class="bouton archiver" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._archivage=!0}>
                  ${O.parametres.archiver}
                </button>`:C}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${O.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${O.parametres.enregistrer}</button>
          </div>`}
    </form>`}render(){let e=O.parametres.groupes,{etat:t}=this.ctx;return x`<section class="carte-param" aria-labelledby="kf-param-groupes">
      <div class="tete-param">
        <h2 id="kf-param-groupes">${e.titre}</h2>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${()=>this.ouvrir(`nouveau`)}>${e.creer}</button>
      </div>
      ${this._edition===`nouveau`?this._formulaire():C}
      ${ni(t).map(n=>x`<div class="ligne-param" data-groupe=${n.id}>
            <span class="nom-param">${n.nom}</span>
            <span class="avatars">
              ${n.membres.map(e=>{let n=t.membres.get(e);return n?x`<kf-avatar .membre=${n} .taille=${26}></kf-avatar>`:C})}
            </span>
            <span class="detail-param">${this._regle(n)}</span>
            <button
              type="button"
              class="bouton petit"
              aria-expanded=${this._edition===n.id?`true`:`false`}
              aria-label=${e.modifierNom(n.nom)}
              @click=${()=>this.ouvrir(n.id)}
            >
              ${O.parametres.modifier}
            </button>
          </div>
          ${this._edition===n.id?this._formulaire():C}`)}
    </section>`}}),P(`kf-choix-avatar`,class extends F{static properties={apercu:{attribute:!1},actuel:{attribute:!1},valeur:{attribute:!1},etiquette:{type:String}};surChoisir=()=>void 0;constructor(){super(),this.actuel=null,this.valeur={avatar:null,avatar_kawaii:null},this.etiquette=``}render(){let e=O.parametres.membres,{avatar:t}=this.valeur,n=lr(this.valeur.avatar_kawaii)?.id??null,r=H(this.apercu.couleur),i={...this.apercu,avatar:null,avatar_kawaii:null};return x`<div class="choix-avatar" role="radiogroup" aria-labelledby=${this.etiquette||C}>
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
        ${this.actuel?x`<button
              type="button"
              role="radio"
              class="avatar-choix"
              data-choix="actuel"
              aria-checked=${!n&&t===this.actuel?`true`:`false`}
              @click=${()=>this.surChoisir({avatar:this.actuel,avatar_kawaii:null})}
            >
              <kf-avatar .membre=${{...i,avatar:this.actuel}} .taille=${40}></kf-avatar>${e.avatarActuel}
            </button>`:C}
        <div class="grille-kawaii">
        ${or.map(e=>{let i=n===e.id;return x`<button
            type="button"
            role="radio"
            class="kawaii-choix"
            data-kawaii=${e.id}
            aria-checked=${i?`true`:`false`}
            aria-label=${e.libelle}
            title=${e.libelle}
            style=${I({background:`color-mix(in srgb, ${r} 22%, var(--kf-surface))`,boxShadow:i?`0 0 0 3px ${r}`:`none`})}
            @click=${()=>this.surChoisir({avatar:t,avatar_kawaii:e.id})}
          >
            <img src=${ur(e.id)??``} alt="" />
            ${i?x`<span class="coche-kawaii" aria-hidden="true" style=${I({background:r})}>✓</span>`:C}
          </button>`})}
        </div>
      </div>
      <span class="aide">${e.kawaiiAide}</span>`}});var ca=[`prenom`,`role`,`couleur`,`avatar`,`avatar_kawaii`,`person`,`utilisateur_id`];P(`kf-param-membres`,class extends F{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},personnes:{attribute:!1},destinataires:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_archivage:{state:!0},_refus:{state:!0},_ouverts:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this.utilisateurs=null,this.personnes=null,this.destinataires=null,this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,this._envoi=!1}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.membres.get(e);this._edition=e,this._form=t?{prenom:t.prenom,role:t.role,couleur:t.couleur,avatar:t.avatar,avatar_kawaii:t.avatar_kawaii??null,person:t.person,utilisateur_id:t.utilisateur_id}:{prenom:``,role:`enfant`,couleur:ia[[...this.ctx.etat.membres.values()].length%ia.length],avatar:null,avatar_kawaii:null,person:null,utilisateur_id:null}}async supprimerDirectement(e){this.ouvrir(e),await this._supprimer()}demanderArchivage(e){this.ouvrir(e),this._archivage=!0}async archiverDirectement(e){this.ouvrir(e),await this._archiver()}_maj(e){this._form&&={...this._form,...e}}async _executer(e,t=null){this._envoi=!0,this._global=null,this._refus=null,this._ouverts=null;try{return await e(),!0}catch(e){let n=Z(e,ca);return this._erreurs=n.champs,this._global=n.global,t&&k(e)===`conflict`&&(this._refus=t),!1}finally{this._envoi=!1}}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;if(!t.prenom.trim()){this._erreurs={prenom:O.parametres.membres.prenomVide};return}if(t.person&&!qi(t.person)){this._erreurs={person:O.parametres.membres.personneTexte};return}let r;if(n===`nouveau`){let e={prenom:t.prenom.trim(),role:t.role,couleur:t.couleur};t.person&&(e.person=t.person),t.avatar_kawaii&&(e.avatar_kawaii=t.avatar_kawaii),t.utilisateur_id&&t.role===`parent`&&(e.utilisateur_id=t.utilisateur_id),r=await this._executer(()=>this.appel(`membre/creer`,e))}else{let e=this.ctx.etat.membres.get(n);if(!e)return;let i=aa({...e,avatar_kawaii:e.avatar_kawaii??null},{...t,prenom:t.prenom.trim()});if(!Object.keys(i).length){this.ouvrir(null);return}r=await this._executer(()=>this.appel(`membre/modifier`,{membre_id:n,...i}))}r&&this.ouvrir(null)}async _supprimer(){let e=this._edition;e&&e!==`nouveau`&&(this._confirmation=!1,await this._executer(()=>this.appel(`membre/supprimer`,{membre_id:e}),`supprimer`)&&this.ouvrir(null))}async _archiver(){let e=this._edition;e&&e!==`nouveau`&&(this._archivage=!1,await this._executer(()=>this.appel(`membre/archiver`,{membre_id:e,archive:!0}),`archiver`)?this.ouvrir(null):this._refus===`archiver`&&(this._ouverts=ea(this.ctx.etat,e).map(e=>e.titre)))}_champCompte(e,t){let n=this._form,r=O.parametres.membres;if(n.role===`enfant`)return x`<div class="champ-fiche">
        <span class="etiquette-champ">${r.compte}</span>
        <span class="aide">${r.enfantSansCompte}</span>
        ${n.utilisateur_id?x`<span class="ligne-lien"
              >${r.lieA(this.utilisateurs?.find(e=>e.id===n.utilisateur_id)?.nom??n.utilisateur_id)}
              <button type="button" class="bouton petit" ?disabled=${e} @click=${()=>this._maj({utilisateur_id:null})}>
                ${r.delier}
              </button></span
            >`:C}
      </div>`;let i=Yi(t,this.utilisateurs??[]);return x`<div class="champ-fiche">
      <label for="kf-membre-compte">${r.compte}</label>
      <select
        id="kf-membre-compte"
        class="champ"
        ?disabled=${e||this.utilisateurs===null}
        aria-invalid=${this._erreurs.utilisateur_id?`true`:`false`}
        aria-describedby=${this._erreurs.utilisateur_id?`kf-membre-compte-erreur`:C}
        .value=${K(n.utilisateur_id??``)}
        @change=${e=>this._maj({utilisateur_id:e.target.value||null})}
      >
        <option value="" ?selected=${!n.utilisateur_id}>${r.aucunCompte}</option>
        ${i.map(e=>x`<option value=${e.id} ?disabled=${e.raison!==null} ?selected=${e.id===n.utilisateur_id}>
            ${e.nom}${e.raison?` (${e.raison})`:``}
          </option>`)}
      </select>
      ${this.utilisateurs===null?x`<span class="aide">${O.parametres.chargement}</span>`:C}
      ${Q(`kf-membre-compte-erreur`,this._erreurs.utilisateur_id)}
    </div>`}_champPersonne(e,t){let n=this._form,r=O.parametres.membres,i=this._erreurs.person;return this.personnes===null?x`<div class="champ-fiche">
        <label for="kf-membre-personne">${r.personne}</label>
        <input
          id="kf-membre-personne"
          class="champ mono"
          placeholder=${r.personneTexte}
          aria-invalid=${i?`true`:`false`}
          .value=${K(n.person??``)}
          @input=${e=>this._maj({person:e.target.value.trim()||null})}
        />
        ${Q(`kf-membre-personne-erreur`,i)}
      </div>`:x`<div class="champ-fiche">
      <label for="kf-membre-personne">${r.personne}</label>
      <select
        id="kf-membre-personne"
        class="champ"
        aria-invalid=${i?`true`:`false`}
        .value=${K(n.person??``)}
        @change=${r=>{let i=r.target.value||null,a=this.personnes?.find(e=>e.entityId===i),o=e||n.role!==`parent`?null:Xi(a,t,this.utilisateurs??[]);this._maj(o?{person:i,utilisateur_id:o}:{person:i})}}
      >
        <option value="" ?selected=${!n.person}>${r.aucune}</option>
        ${this.personnes.map(e=>x`<option value=${e.entityId} ?selected=${e.entityId===n.person}>${e.nom} (${e.entityId})</option>`)}
      </select>
      ${Q(`kf-membre-personne-erreur`,i)}
    </div>`}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return C;let n=O.parametres.membres,r=t===`nouveau`?null:this.ctx.etat.membres.get(t)??null,i=r!==null&&r.id===this.ctx.acteur.membreId,a=r?Qi(this.ctx.etat,r.id):!1,o={id:`apercu`,prenom:e.prenom||`?`,role:e.role,couleur:e.couleur,avatar:null,avatar_kawaii:null,person:null,utilisateur_id:null,archive:!1},s=this._refus===`supprimer`&&r!==null&&!i;return x`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?x`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${oa(this._ouverts)}
            ${s?x`<span class="aide">${n.historiqueAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${()=>this._archivage=!0}>
                    ${O.parametres.archiver}
                  </button>`:C}
          </div>`:C}
      ${i?x`<p class="aide">${n.soiMeme}</p>`:C}
      <div class="champ-fiche">
        <label for="kf-membre-prenom">${n.prenom}</label>
        <input
          id="kf-membre-prenom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.prenom?`true`:`false`}
          aria-describedby=${this._erreurs.prenom?`kf-membre-prenom-erreur`:C}
          .value=${K(e.prenom)}
          @input=${e=>this._maj({prenom:e.target.value})}
        />
        ${Q(`kf-membre-prenom-erreur`,this._erreurs.prenom)}
      </div>
      <div class="champ-fiche">
        <span id="kf-membre-lbl-role" class="etiquette-champ">${n.role}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-membre-lbl-role">
          ${[`parent`,`enfant`].map(t=>x`<button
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
        ${Q(`kf-membre-role-erreur`,this._erreurs.role)}
      </div>
      ${sa(`kf-membre-couleur`,e.couleur,e=>this._maj({couleur:e}),this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-membre-lbl-avatar" class="etiquette-champ">${n.avatar}</span>
        <kf-choix-avatar
          etiquette="kf-membre-lbl-avatar"
          .apercu=${o}
          .actuel=${r?.avatar??null}
          .valeur=${{avatar:e.avatar,avatar_kawaii:e.avatar_kawaii}}
          .surChoisir=${e=>this._maj(e)}
        ></kf-choix-avatar>
        ${Q(`kf-membre-avatar-erreur`,this._erreurs.avatar_kawaii??this._erreurs.avatar)}
      </div>
      ${this._champPersonne(i,r)} ${this._champCompte(i,r)}
      ${a?x`<p class="aide">${n.historique}</p>`:C}
      ${this._archivage?x`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${n.confirmerArchivage(r?.prenom??``)}
            .libelle=${O.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._archiver()}
            .surAnnuler=${()=>this._archivage=!1}
          ></kf-confirmation-inline>`:this._confirmation?x`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.prenom??``)}
            .libelle=${O.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:x`<div class="boutons">
            ${r?x`<button type="button" class="bouton texte-erreur" ?disabled=${i||this._envoi||!this.ctx.actif} title=${i?n.soiMeme:``} @click=${()=>this._confirmation=!0}>
                  ${O.parametres.supprimer}
                </button>
                <button
                  type="button"
                  class="bouton archiver"
                  ?disabled=${i||this._envoi||!this.ctx.actif}
                  title=${i?n.soiArchiver:``}
                  @click=${()=>this._archivage=!0}
                >
                  ${O.parametres.archiver}
                </button>`:C}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${O.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${O.parametres.enregistrer}</button>
          </div>`}
    </form>`}_telephones(e){if(e.role!==`parent`||this.destinataires===null)return C;let t=this.destinataires.find(t=>t.membre_id===e.id)?.cibles.length??0,n=O.parametres.membres;return x`<span class="notif-membre">${t?n.telephones(t):n.aucunTelephone}</span>`}render(){let e=O.parametres.membres,t=ti(this.ctx.etat);return x`<section class="carte-param" aria-labelledby="kf-param-membres">
      <div class="tete-param">
        <h2 id="kf-param-membres">${e.titre}</h2>
        <span class="nombre">${t.length}</span>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${()=>this.ouvrir(`nouveau`)}>${e.ajouter}</button>
      </div>
      ${this._edition===`nouveau`?x`<div class="ligne-param ouverte"><strong>${e.nouveau}</strong></div>${this._formulaire()}`:C}
      ${t.map(t=>x`<div class="ligne-param" data-membre=${t.id}>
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
              ${O.parametres.modifier}
            </button>
          </div>
          ${this._edition===t.id?this._formulaire():C}`)}
    </section>`}});function la(e){return`notifier_${e}`}function ua(e,t){return e.etat.reglages[la(t)]!==!1}P(`kf-param-notifications`,class extends F{static properties={ctx:{attribute:!1},destinataires:{attribute:!1},erreurDestinataires:{type:Boolean},_erreurs:{state:!0},_tests:{state:!0}};appel=()=>Promise.resolve();tester=()=>Promise.resolve({envoyees:[],erreurs:[]});constructor(){super(),this.destinataires=null,this.erreurDestinataires=!1,this._erreurs={},this._tests={}}async _envoyer(e,t,n){this._erreurs={...this._erreurs,[e]:void 0};try{await this.appel(t,n)}catch(t){this._erreurs={...this._erreurs,[e]:Z(t,[]).global??``},this.requestUpdate()}}_basculerFamille(e){let t=la(e);this._envoyer(t,`reglages/modifier`,{[t]:!ua(this.ctx,e)})}_basculerParent(e,t){let n=new Set(e.notifications_coupees??[]);n.has(t)?n.delete(t):n.add(t),this._envoyer(e.id,`membre/modifier`,{membre_id:e.id,notifications_coupees:ot.filter(e=>n.has(e))})}async _tester(e){let t=O.parametres.notifications;if(this._tests[e.id]?.envoi)return;this._tests={...this._tests,[e.id]:{envoi:!0,message:null,erreur:!1}};let n;try{let r=await this.tester(e.id);n=r.erreurs.length?{envoi:!1,message:t.testErreur(r.erreurs.map(e=>`${e.service} (${e.message})`).join(`, `)),erreur:!0}:{envoi:!1,message:t.testEnvoye(r.envoyees.length),erreur:!1}}catch(e){n={envoi:!1,message:Z(e,[]).global,erreur:!0}}this._tests={...this._tests,[e.id]:n}}_famille(){let e=O.parametres.notifications;return ot.map(t=>{let n=ua(this.ctx,t),{libelle:r,aide:i}=e.types[t],a=this._erreurs[la(t)];return x`<div class="ligne-option" data-notifier=${t}>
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
        ${a?x`<span class="erreur-champ">${a}</span>`:C}
      </div>`})}_telephones(e){let t=O.parametres.notifications;if(this.erreurDestinataires)return x`<span class="aide">${t.erreurLecture}</span>`;if(this.destinataires===null)return x`<span class="aide">${t.chargement}</span>`;let n=this.destinataires.find(t=>t.membre_id===e.id)?.cibles??[];return n.length?x`<span class="aide telephones" title=${n.map(e=>e.lien?e.service:`${e.service} (${t.sansLien})`).join(`
`)}>${t.telephones(n.length)}</span>`:x`<span class="aide aucun-telephone">${t.aucunTelephone}</span>`}_parent(e){let t=O.parametres.notifications,n=new Set(e.notifications_coupees??[]),r=this.destinataires?.find(t=>t.membre_id===e.id)?.cibles??[],i=this._tests[e.id],a=this._erreurs[e.id];return x`<div class="ligne-notif-parent" data-parent=${e.id}>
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
        ${ot.map(r=>{let i=ua(this.ctx,r),a=t.types[r].court;return x`<button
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
            ${i?C:x`<span class="aide">${t.coupeFamille}</span>`}
          </button>`})}
      </div>
      ${i?.message?x`<span class=${i.erreur?`erreur-champ resultat-test`:`aide resultat-test`} role="status"
            >${i.message}</span
          >`:C}
      ${a?x`<span class="erreur-champ">${a}</span>`:C}
    </div>`}render(){let e=O.parametres.notifications,t=[...this.ctx.etat.membres.values()].filter(e=>e.role===`parent`&&!e.archive);return x`<section class="carte-param notifications-parents" aria-labelledby="kf-param-notifications">
      <div class="tete-param">
        <h2 id="kf-param-notifications">${e.titre}</h2>
        <span class="espace"></span>
        <span class="mention">${e.companion}</span>
      </div>
      <span class="etiquette-champ">${e.famille}</span>
      ${this._famille()}
      <span class="etiquette-champ">${e.parents}</span>
      ${t.length?t.map(e=>this._parent(e)):x`<span class="aide">${e.aucunParent}</span>`}
    </section>`}});var da={limite_en_cours:[1,20],archiver_fait_apres_jours:[1,365]};P(`kf-param-options`,class extends F{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},erreurComptes:{type:Boolean},_ecranDemande:{state:!0},_erreurEcrans:{state:!0},_erreurs:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();lireComptes=()=>Promise.resolve(this.utilisateurs);constructor(){super(),this.utilisateurs=null,this.erreurComptes=!1,this._ecranDemande=null,this._erreurEcrans=null,this._erreurs={},this._envoi=!1}demanderEcran(e,t){this._ecranDemande={id:e,ajout:t}}async _reglage(e,t){this._erreurs={...this._erreurs,[t]:void 0};try{await this.appel(`reglages/modifier`,e)}catch(e){this._erreurs={...this._erreurs,[t]:Z(e,[]).global??``},this.requestUpdate()}}_nombre(e,t){let n=t.target,r=Number(n.value),[i,a]=da[e],o=this.ctx.etat.reglages[e];!Number.isInteger(r)||r<i||r>a?(this._erreurs={...this._erreurs,[e]:O.parametres.options.borne(i,a)},n.value=String(o)):r!==o&&this._reglage({[e]:r},e)}async _confirmerEcran(){let e=this._ecranDemande;if(e&&!this._envoi){this._envoi=!0,this._erreurEcrans=null;try{let t=await this.lireComptes();if(!t){this._erreurEcrans=O.parametres.erreurComptes;return}let n=t.filter(e=>e.ecran).map(e=>e.id);if(n.includes(e.id)===e.ajout){this._ecranDemande=null;return}let r=e.ajout?[...n,e.id]:n.filter(t=>t!==e.id);await this.appel(`ecrans/modifier`,{ecrans_partages:r}),this._ecranDemande=null}catch(e){this._erreurEcrans=Z(e,[]).global}finally{this._envoi=!1}}}_texteRetrait(e,t){let n=O.parametres.options;if(e?.membre_id){let r=this.ctx.etat.membres.get(e.membre_id)?.prenom??e.membre_id;return{texte:n.confirmerRetraitLie(t,r),danger:!0}}return e?.admin?{texte:n.confirmerRetraitAdmin(t),danger:!0}:{texte:n.confirmerRetrait(t),danger:!1}}_interrupteur(e,t,n,r=C){let i=this.ctx.etat.reglages[e];return x`<div class="ligne-option" data-reglage=${e}>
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
      ${this._erreurs[e]?x`<span class="erreur-champ">${this._erreurs[e]}</span>`:C}
    </div>`}_champNombre(e,t,n,r){let[i,a]=da[e];return x`<span class="ligne-nombre"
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
      >${this._erreurs[e]?x`<span class="erreur-champ">${this._erreurs[e]}</span>`:C}`}_ecrans(){let e=O.parametres.options,t=(this.utilisateurs??[]).filter(e=>e.eligible_ecran||e.ecran),n=this._ecranDemande,r=n?this.utilisateurs?.find(e=>e.id===n.id):void 0,i=n?r?.nom??n.id:``,a=this._texteRetrait(r,i),o=this.erreurComptes&&this._erreurEcrans===O.parametres.erreurComptes?null:this._erreurEcrans;return x`<section class="carte-param ecrans" aria-labelledby="kf-param-ecrans">
      <div class="tete-param"><h2 id="kf-param-ecrans">${e.ecrans}</h2></div>
      ${this.erreurComptes?x`<div class="bandeau erreur" role="alert">${O.parametres.erreurComptes}</div>`:C}
      ${o?x`<div class="bandeau erreur" role="alert">${o}</div>`:C}
      <span id="kf-lbl-ecrans" class="etiquette-champ">${e.comptesDeclares}</span>
      <div class="liste-ecrans" role="group" aria-labelledby="kf-lbl-ecrans">
        ${this.utilisateurs===null&&!this.erreurComptes?x`<span class="aide">${O.parametres.chargement}</span>`:t.length?t.map(t=>{let n=t.ecran&&!t.eligible_ecran;return x`<button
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
                </button>`}):x`<span class="aide">${e.aucunCompte}</span>`}
      </div>
      ${n?x`<kf-confirmation-inline
            .texte=${n.ajout?e.confirmerAjout(i):a.texte}
            .libelle=${e.confirmer}
            .danger=${!n.ajout&&a.danger}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._confirmerEcran()}
            .surAnnuler=${()=>this._ecranDemande=null}
          ></kf-confirmation-inline>`:C}
      <dl class="explication-ecran">
        <dt>${e.droits}</dt>
        <dd>${e.droitsTexte}</dd>
        <dt>${e.quiAgit}</dt>
        <dd>${e.quiAgitTexte}</dd>
      </dl>
      <p class="aide">${e.rappel}</p>
    </section>`}render(){let e=O.parametres.options,t=this.ctx.etat.reglages;return x`${this._ecrans()}
      <section class="carte-param options" aria-labelledby="kf-param-options">
        <div class="tete-param"><h2 id="kf-param-options">${e.titre}</h2></div>
        ${this._interrupteur(`enfants_creent_directement`,e.enfantsCreent,e.enfantsCreentAide)}
        ${this._interrupteur(`archiver_fait`,e.faitsVisibles,t.archiver_fait?e.faitsVisiblesAide:e.faitsTousVisibles,this._champNombre(`archiver_fait_apres_jours`,e.faitsVisibles,e.jours,t.archiver_fait))}
        ${this._interrupteur(`limite_en_cours_active`,e.limite,e.limiteAide,this._champNombre(`limite_en_cours`,e.limite,e.parEnfant,t.limite_en_cours_active))}
      </section>`}});var fa=[`obligatoire`,`coup_de_main`],pa=[`nom`,`icone`,`couleur`,`nature_par_defaut`,`archive`];P(`kf-param-projets`,class extends F{static properties={ctx:{attribute:!1},etats:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_envoi:{state:!0},_icones:{state:!0},_refusSuppression:{state:!0},_erreurLigne:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this.etats=null,this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._envoi=!1,this._icones=!1,this._refusSuppression=!1,this._erreurLigne=null}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._icones=!1,this._refusSuppression=!1,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.projets.get(e);this._edition=e,this._form=t?{nom:t.nom,icone:t.icone,couleur:t.couleur,nature_par_defaut:t.nature_par_defaut}:{nom:``,icone:`mdi:folder`,couleur:ia[this.ctx.etat.projets.size%ia.length],nature_par_defaut:`coup_de_main`}}async _executer(e){this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){let t=Z(e,pa);return this._erreurs=t.champs,this._global=t.global,!1}finally{this._envoi=!1}}async _natureLigne(e,t){if(e.nature_par_defaut!==t){this._erreurLigne=null;try{await this.appel(`projet/modifier`,{projet_id:e.id,nature_par_defaut:t})}catch(e){this._erreurLigne=Z(e,[]).global}}}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;let r=t.nom.trim();if(!r){this._erreurs={nom:O.parametres.nomVide};return}let i;if(n===`nouveau`)i=await this._executer(()=>this.appel(`projet/creer`,{...t,nom:r}));else{let e=this.ctx.etat.projets.get(n);if(!e)return;let a=aa(e,{...t,nom:r});if(!Object.keys(a).length){this.ouvrir(null);return}i=await this._executer(()=>this.appel(`projet/modifier`,{projet_id:n,...a}))}i&&this.ouvrir(null)}async _archiver(e){await this._executer(()=>this.appel(`projet/modifier`,{projet_id:e.id,archive:!e.archive})),this._refusSuppression=!1}async _supprimer(){let e=this._edition;e&&(this._confirmation=!1,await this._executer(()=>this.appel(`projet/supprimer`,{projet_id:e}))?this.ouvrir(null):this._refusSuppression=!0)}_natures(e){return x`<div class="segment-fiche petit" role="radiogroup" aria-label=${O.parametres.projets.natureLibelle(e.nom)}>
      ${fa.map(t=>x`<button
          type="button"
          role="radio"
          data-valeur=${t}
          aria-checked=${e.nature_par_defaut===t?`true`:`false`}
          ?disabled=${!this.ctx.actif}
          @click=${()=>void this._natureLigne(e,t)}
        >
          ${t===`coup_de_main`?O.natures.coupDeMainEtoile:O.natures.obligatoire}
        </button>`)}
    </div>`}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return C;let n=O.parametres.projets,r=t===`nouveau`?null:this.ctx.etat.projets.get(t)??null;return x`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?x`<div class="bandeau erreur" role="alert">
            ${this._global}
            ${this._refusSuppression&&r&&!r.archive?x`<button type="button" class="bouton petit" @click=${()=>void this._archiver(r)}>${n.archiverPlutot}</button>`:C}
          </div>`:C}
      <div class="champ-fiche">
        <label for="kf-projet-nom">${n.nom}</label>
        <input
          id="kf-projet-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom?`true`:`false`}
          .value=${K(e.nom)}
          @input=${e=>this._form={...this._form,nom:e.target.value}}
        />
        ${Q(`kf-projet-nom-erreur`,this._erreurs.nom)}
      </div>
      <div class="champ-fiche">
        <span class="etiquette-champ">${n.icone}</span>
        <div class="ligne-icone">
          <span class="icone-projet-param" style=${I({color:H(e.couleur)})}
            ><kf-icone .icone=${e.icone}></kf-icone></span
          ><code class="mono">${e.icone}</code>
          <button type="button" class="bouton petit" aria-expanded=${this._icones?`true`:`false`} @click=${()=>this._icones=!this._icones}>
            ${O.fiche.chercherIcone}
          </button>
        </div>
        ${this._icones?x`<kf-recherche-icone
              .valeur=${e.icone}
              .surChoisir=${e=>{this._form={...this._form,icone:e},this._icones=!1}}
            ></kf-recherche-icone>`:C}
        ${Q(`kf-projet-icone-erreur`,this._erreurs.icone)}
      </div>
      ${sa(`kf-projet-couleur`,e.couleur,e=>this._form={...this._form,couleur:e},this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-projet-lbl-nature" class="etiquette-champ">${n.natureParDefaut}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-projet-lbl-nature">
          ${fa.map(t=>x`<button
              type="button"
              role="radio"
              data-valeur=${t}
              aria-checked=${e.nature_par_defaut===t?`true`:`false`}
              @click=${()=>this._form={...this._form,nature_par_defaut:t}}
            >
              ${t===`coup_de_main`?O.natures.coupDeMainEtoile:O.natures.obligatoire}
            </button>`)}
        </div>
      </div>
      ${this._confirmation?x`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.nom??``)}
            .libelle=${O.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:x`<div class="boutons">
            ${r?x`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._confirmation=!0}>
                    ${O.parametres.supprimer}
                  </button>
                  <button type="button" class="bouton" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>void this._archiver(r)}>
                    ${r.archive?n.desarchiver:n.archiver}
                  </button>`:C}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${O.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${O.parametres.enregistrer}</button>
          </div>`}
    </form>`}_entite(e){let t=na(this.etats,e);return t?x`<span class="entite-todo mono" title=${O.parametres.projets.entite(t)}>${t}</span>`:C}render(){let e=O.parametres.projets,{etat:t}=this.ctx;return x`<section class="carte-param" aria-labelledby="kf-param-projets">
      <div class="tete-param">
        <h2 id="kf-param-projets">${e.titre}</h2>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${()=>this.ouvrir(`nouveau`)}>${e.nouveau}</button>
      </div>
      ${this._erreurLigne?x`<div class="bandeau erreur" role="alert">${this._erreurLigne}</div>`:C}
      ${this._edition===`nouveau`?this._formulaire():C}
      ${[...t.projets.values()].map(n=>x`<div class="ligne-param ligne-projet-param" data-projet=${n.id}>
            <span class="pastille grande" style=${I({background:H(n.couleur)})}></span>
            <span class="icone-projet-param" style=${I({color:H(n.couleur)})}><kf-icone .icone=${n.icone}></kf-icone></span>
            <span class="nom-param"
              >${n.nom}<span class="detail-param">${e.ouverts(ra(t,n.id))}</span>
              ${n.archive?x`<span class="mention">${e.archive}</span>`:C}</span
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
              ${O.parametres.modifier}
            </button>
          </div>
          ${this._edition===n.id?this._formulaire():C}`)}
      <p class="aide">${e.note}</p>
    </section>`}}),P(`kf-param-recurrences`,class extends F{static properties={ctx:{attribute:!1},_confirmation:{state:!0},_erreur:{state:!0},_envoi:{state:!0},_reprise:{state:!0}};appel=()=>Promise.resolve();ouvrirCarte=()=>void 0;constructor(){super(),this._confirmation=null,this._erreur=null,this._envoi=null,this._reprise=null}willUpdate(e){super.willUpdate(e);let t=this._reprise;if(t&&this._envoi!==t.id){let e=this.ctx.etat.recurrences.get(t.id);(!e||e.active)&&(this._reprise=null)}}async _envoyer(e,t,n={}){this._envoi=e.id,this._erreur=null;try{await this.appel(t,{recurrence_id:e.id,version:e.version,...n}),this._confirmation=null}catch(e){this._erreur=Z(e,[]).global}finally{this._envoi=null}}_focaliser(e){this.updateComplete.then(()=>this.querySelector(e)?.focus())}ouvrirReprise(e){let t=this.ctx.etat.recurrences.get(e);t&&!t.active&&t.terminee_le&&(this._ouvrirReprise(t),this.updateComplete.then(()=>this.querySelector(`[data-regle="${e}"]`)?.scrollIntoView?.({block:`nearest`})))}_ouvrirReprise(e){this._erreur=null,this._confirmation=null,this._reprise={id:e.id,base:e,brouillon:Mn(e),erreurFin:null,erreur:null},this._focaliser(`[data-regle="${e.id}"] .reprise-fin [role=radio][aria-checked=true]`)}_fermerReprise(e){this._reprise=null,this._focaliser(`[data-regle="${e.id}"] button.reprendre`)}_majReprise(e){let t=this._reprise;t&&(this._reprise={...t,brouillon:{...t.brouillon,...e},erreurFin:null})}async _reprendre(e){let t=this._reprise;if(!t||t.id!==e.id||this._envoi!==null)return;let n=Pn(t.brouillon);if(n){this._reprise={...t,erreurFin:n,erreur:null},this._focaliser(`[data-regle="${e.id}"] .reprise-fin [data-champ=reprise-fin]`);return}this._envoi=e.id,this._reprise={...t,erreurFin:null,erreur:null};let r=t.base;try{Nn(r,t.brouillon)&&(r=(await this.appel(`recurrence/modifier`,{recurrence_id:e.id,version:r.version,fin:An(t.brouillon)}))?.recurrence??this.ctx.etat.recurrences.get(e.id)??r,this._reprise?.id===e.id&&(this._reprise={...this._reprise,base:r})),await this.appel(`recurrence/activer`,{recurrence_id:e.id,version:r.version,active:!0}),this._reprise=null,this._focaliser(`[data-regle="${e.id}"] .boutons-regle button`)}catch(t){let n=this._reprise;if(n?.id!==e.id)return;if(k(t)===`version_conflict`){let t=this.ctx.etat.recurrences.get(e.id)??r;this._reprise={...n,base:t,erreur:O.recurrence.repriseConflitVersion}}else{let{champs:e,global:r}=Z(t,[`fin`]);this._reprise={...n,erreurFin:e.fin??null,erreur:r}}}finally{this._envoi=null}}_editeurFin(e,t){let n=O.recurrence,r=t.brouillon,i=e.id,a=this._envoi!==null||!this.ctx.actif,o=`kf-reprise-erreur-${i}`,s=`kf-reprise-aide-${i}`,c=t.erreurFin?`true`:`false`,l=t.erreurFin?o:C;return x`<form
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
          ${yn.map(e=>x`<button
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
        ${r.fin===`le`?x`<input
              class="champ court"
              type="date"
              data-champ="reprise-fin"
              aria-label=${n.dateFin}
              min=${e.debut}
              aria-invalid=${c}
              aria-describedby=${l}
              .value=${K(r.finDate)}
              @input=${e=>this._majReprise({finDate:e.target.value})}
            />`:C}
        ${r.fin===`apres`?x`<div class="ligne-intervalle">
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
                .value=${K(String(r.finNombre))}
                @input=${e=>this._majReprise({finNombre:Number(e.target.value)})}
              />
              <span>${n.fois}</span>
            </div>`:C}
        ${t.erreurFin?x`<span class="erreur-champ" id=${o}>${t.erreurFin}</span>`:C}
      </div>
      ${t.erreur?x`<div class="bandeau erreur" role="alert">${t.erreur}</div>`:C}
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
    </form>`}_etat(e){let t=O.recurrence.etats;return e.active?t.active:e.terminee_le?t.terminee(Pt(e.terminee_le)):t.arretee}_picto(e){let t=e.modele.picto,n=Gt(t);return!t||!n?x`<span class="picto-regle" aria-hidden="true">${q}</span>`:x`<span class="picto-regle" aria-hidden="true"
      >${n===`emoji`?t:x`<kf-icone .icone=${t} .repli=${t.slice(4)}></kf-icone>`}</span
    >`}_boutons(e){let t=O.recurrence,n=this._envoi!==null||!this.ctx.actif;return this._confirmation===e.id?x`<kf-confirmation-inline
        .texte=${t.confirmerSupprimerRegle}
        .libelle=${t.boutonSupprimerRegle}
        .danger=${!0}
        .occupe=${this._envoi===e.id}
        .surConfirmer=${()=>void this._envoyer(e,`recurrence/supprimer`)}
        .surAnnuler=${()=>this._confirmation=null}
      ></kf-confirmation-inline>`:!e.active&&this._reprise?.id===e.id?this._editeurFin(e,this._reprise):x`<div class="boutons-regle">
      ${e.active?x`<button
            type="button"
            class="bouton petit arreter"
            ?disabled=${n}
            @click=${()=>void this._envoyer(e,`recurrence/activer`,{active:!1})}
          >
            ${t.arreterCourt}
          </button>`:x`<button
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
    </div>`}_ligne(e){let t=O.recurrence,{etat:n}=this.ctx,r=e.active?nr(e,n):void 0,i=this._etat(e);return x`<li class="ligne-param ligne-regle ${e.active?``:`archive-grise`}" data-regle=${e.id}>
      ${this._picto(e)}
      <div class="texte-regle">
        <span class="nom-param">${e.modele.titre}
          <span class="badge-etat ${e.active?`active`:e.terminee_le?`terminee`:`arretee`}"
            >${i}</span
          ></span
        >
        <span class="aide resume-regle">${Zn(e,n)}</span>
        ${r?x`<button
              type="button"
              class="lien ouvrir-carte"
              aria-label=${t.ouvrirCarteDe(e.modele.titre)}
              @click=${()=>this.ouvrirCarte(r.id)}
            >
              ${t.ouvrirCarte}
            </button>`:C}
      </div>
      ${this._boutons(e)}
    </li>`}render(){let e=O.recurrence,t=[...this.ctx.etat.recurrences.values()].sort((e,t)=>Number(t.active)-Number(e.active)||e.modele.titre.localeCompare(t.modele.titre,`fr`));return x`<section class="carte-param recurrences" aria-labelledby="kf-param-recurrences">
      <div class="tete-param">
        <h2 id="kf-param-recurrences">${e.titreParametres}</h2>
        ${t.length?x`<span class="nombre">${t.length}</span>`:C}
      </div>
      ${this._erreur?x`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:C}
      ${t.length?x`<ul class="liste-regles">
            ${t.map(e=>this._ligne(e))}
          </ul>`:x`<p class="aide">${e.aucune}</p>`}
    </section>`}}),P(`kf-parametres`,class extends F{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},erreurComptes:{type:Boolean},personnes:{attribute:!1},etats:{attribute:!1},destinataires:{attribute:!1},erreurDestinataires:{type:Boolean}};appel=()=>Promise.resolve();tester=()=>Promise.resolve({envoyees:[],erreurs:[]});lireComptes=()=>Promise.resolve(this.utilisateurs);surRetour=()=>void 0;ouvrirCarte=()=>void 0;ouvrir=``;constructor(){super(),this.utilisateurs=null,this.erreurComptes=!1,this.personnes=null,this.etats=null,this.destinataires=null,this.erreurDestinataires=!1}async firstUpdated(){let[e,t]=this.ouvrir.split(`:`);if(!e)return;await this.updateComplete;let n=this.querySelector(`kf-param-membres`),r=this.querySelector(`kf-param-projets`),i=this.querySelector(`kf-param-options`),a=this.querySelector(`kf-param-groupes`),o=this.querySelector(`kf-param-archives`);if(e===`membre`&&t&&n?.ouvrir(t),e===`archiver-membre`&&t&&n?.demanderArchivage(t),e===`archiver-groupe`&&t&&a?.demanderArchivage(t),e===`refus-archivage`&&t&&n?.archiverDirectement(t),e===`archives`&&o?.deplier(),e===`recurrences`||e===`reprise`){let n=this.querySelector(`kf-param-recurrences`);n?.scrollIntoView?.({block:`start`}),e===`reprise`&&t&&n?.ouvrirReprise(t)}if(e===`notifications`&&this.querySelector(`kf-param-notifications`)?.scrollIntoView?.({block:`start`}),e===`projet`&&t&&r?.ouvrir(t),e===`refus-membre`){let e=[...this.ctx.etat.membres.values()].find(e=>e.id!==this.ctx.acteur.membreId&&Qi(this.ctx.etat,e.id));e&&n?.supprimerDirectement(e.id)}if(e===`confirmer-ecran`){let e=()=>{let t=this.utilisateurs?.find(e=>e.eligible_ecran&&!e.ecran);t?i?.demanderEcran(t.id,!0):setTimeout(e,100)};e()}}render(){let e=O.parametres;return x`<div class="parametres">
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
        ></kf-param-recurrences>
        <kf-param-archives .ctx=${this.ctx} .appel=${this.appel}></kf-param-archives>
      </div>
    </div>`}}),P(`kf-qui-es-tu`,class extends F{static properties={etat:{attribute:!1}};surChoisir=()=>void 0;render(){let e=[...this.etat.membres.values()].filter(e=>e.role===`enfant`&&!e.archive);return e.length===0?x`<div class="bandeau alerte" role="status">${O.ecran.aucunEnfant}</div>`:x`<section class="qui-es-tu" aria-labelledby="kf-titre-qui">
      <h1 id="kf-titre-qui">${O.ecran.quiEsTu}</h1>
      <div class="enfants">
        ${e.map(e=>x`<button type="button" class="bouton-enfant" data-membre=${e.id} @click=${()=>this.surChoisir(e.id)}>
            <kf-avatar .membre=${e} .taille=${128}></kf-avatar>
            <span class="prenom">${e.prenom}</span>
            <span class="taches">${O.ecran.taches(Zr(this.etat,e.id))}</span>
          </button>`)}
      </div>
      <span class="note-ecran">${O.ecran.note}</span>
    </section>`}}),P(`kf-vue-projet`,class extends F{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.visibles=[],this.tickets=[]}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=X(e),n=this.vue.projets?.[0]??null,r=n?e.projets.get(n):void 0;if(!r)return x`<p class="message-central">${O.projet.aucun}</p>`;let i=Qr(this.tickets),a=i.total?Math.round(i.faits/i.total*100):0,o=H(r.couleur),s=this.vue.regroupement===`personne`?Kr(this.tickets,e,{membres:Y(this.vue,e),garderVides:!1,complets:!0}):null;return x`<div class="onglets-projets" role="tablist" aria-label=${O.projet.onglets}>
        ${t.map(e=>x`<button
            type="button"
            role="tab"
            aria-selected=${e.id===n?`true`:`false`}
            @click=${()=>this._changer({projets:[e.id]})}
          >
            <span class="pastille" style=${I({background:H(e.couleur)})}></span>${e.nom}
            <span class="nombre-ouverts">${$r(this.visibles,e.id)}</span>
          </button>`)}
      </div>
      <div class="entete-projet">
        <span class="icone-projet" style=${I({background:o})}
          ><kf-icone .icone=${r.icone} .repli=${[...r.nom][0]??``}></kf-icone
        ></span>
        <div>
          <h2>${r.nom}${r.archive?x` <span class="mention">${O.carte.archive}</span>`:C}</h2>
          <span class="mention">${O.projet.resume(i.total,i.idees)}</span>
        </div>
        <div class="avancement">
          <span class="mention">${O.projet.avancement} · ${O.projet.faits(i.faits,i.total)}</span>
          <span
            class="barre"
            role="progressbar"
            aria-label=${O.projet.avancement}
            aria-valuemin="0"
            aria-valuemax=${i.total}
            aria-valuenow=${i.faits}
            ><span style=${I({width:`${a}%`})}></span
          ></span>
        </div>
        <span class="espace"></span>
        <span class="etiquette-filtre">${O.filtres.couloirs}</span>
        <div class="segment">
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`false`:`true`}
            @click=${()=>this._changer({regroupement:`aucun`})}
          >
            ${O.filtres.aucun}
          </button>
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`true`:`false`}
            @click=${()=>this._changer({regroupement:`personne`})}
          >
            ${O.filtres.parPersonne}
          </button>
        </div>
      </div>
      <kf-tableau .ctx=${this.ctx} .tickets=${this.tickets} .couloirs=${s}></kf-tableau>`}});var ma=class{envoyer;notifier;changement;_surcouches=/* @__PURE__ */ new Map;_enEnvoi=/* @__PURE__ */ new Set;constructor(e,t,n){this.envoyer=e,this.notifier=t,this.changement=n}get surcouches(){return this._surcouches}get enEnvoi(){return this._enEnvoi}async deplacer(e){let t=e.ticket.id;return!this._enEnvoi.has(t)&&(this._surcouches.set(t,{statut:e.statut,ordre:e.ordre??2**53-1}),this._executer(t,()=>this.envoyer(e),!0))}action(e,t){return this._enEnvoi.has(e)?Promise.resolve(!1):this._executer(e,t,!1)}annulerSurcouches(){this._surcouches.size!==0&&(this._surcouches.clear(),this.changement())}async _executer(e,t,n){this._enEnvoi.add(e),this.changement();let r=!1,i=null;try{await t(),r=!0}catch(e){i=e}return this._surcouches.delete(e),this._enEnvoi.delete(e),this.changement(),r||this.notifier(He(i,n)),r}};function ha(e,t){if(t.size===0)return e;let n=new Map(e);for(let[e,r]of t){let t=n.get(e);t&&n.set(e,{...t,statut:r.statut,ordre:r.ordre})}return n}var ga=12e4,_a=class{surRetour;horloge;delai;_enfant=null;_minuterie=null;constructor(e,t=Le,n=ga){this.surRetour=e,this.horloge=t,this.delai=n}get enfantChoisi(){return this._enfant}choisir(e){this._enfant=e,this.activite()}oublier(){this._arreterMinuterie(),this._enfant!==null&&(this._enfant=null,this.surRetour())}activite(){this._enfant!==null&&(this._arreterMinuterie(),this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this.oublier()},this.delai))}verifier(e){if(this._enfant===null)return;let t=e.membres.get(this._enfant);(!t||t.role!==`enfant`||t.archive)&&this.oublier()}arreter(){this._arreterMinuterie()}_arreterMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}};function va(e,t){if(e.length===0)return;let n=Math.max(0,Math.min(t,e.length));return n===0?e[0]-1:n===e.length?e[e.length-1]+1:(e[n-1]+e[n])/2}var ya=(e,t,n)=>t>=e.left&&t<=e.right&&n>=e.top&&n<=e.bottom;function ba(e,t){if(e.onglet)return e.cartes.length;let n=e.cartes.findIndex(e=>t<(e.rect.top+e.rect.bottom)/2);return n===-1?e.cartes.length:n}function xa(e,t,n,r){let i=[...e].sort((e,t)=>Number(!!t.onglet)-Number(!!e.onglet)).find(e=>ya(e.rect,t,n));return!i||!i.autorisee||!i.onglet&&i.couloir!==r?null:{zone:i,index:ba(i,n)}}var $={nom:`repos`},Sa=(e,t,n,r)=>Math.hypot(n-e,r-t);function Ca(e,t){switch(e.nom){case`repos`:return t.type===`bas`?t.pointeur===`doigt`?{etat:{nom:`arme_doigt`,x0:t.x,y0:t.y},effet:`armer_minuterie`}:{etat:{nom:`arme_souris`,x0:t.x,y0:t.y},effet:`aucun`}:{etat:e,effet:`aucun`};case`arme_souris`:return t.type===`deplace`?Sa(e.x0,e.y0,t.x,t.y)>4?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`demarrer`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:$,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`};case`arme_doigt`:return t.type===`minuterie`?{etat:{nom:`glisse`,x:e.x0,y:e.y0},effet:`demarrer`}:t.type===`deplace`?Sa(e.x0,e.y0,t.x,t.y)>8?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:$,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`};case`glisse`:return t.type===`deplace`?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`suivre`}:t.type===`haut`?{etat:$,effet:`deposer`}:t.type===`echap`||t.type===`annule`?{etat:$,effet:`retour`}:{etat:e,effet:`aucun`}}}var wa=12,Ta=e=>({left:e.left,top:e.top,right:e.right,bottom:e.bottom}),Ea=class{hote;options;_etat=$;_ticket=null;_couloir=``;_carte=null;_pointeurId=null;_minuterie=null;_zones=[];_fantome=null;_decalage={x:0,y:0};_dernier={x:0,y:0};_defilement=null;_animation=null;_clicIgnore=null;_ticketClicIgnore=null;constructor(e,t){this.hote=e,this.options=t,e.addController(this)}get ticketGlisse(){return this._etat.nom===`glisse`?this._ticket:null}hostConnected(){this.hote.addEventListener(`pointerdown`,this._surBas),this.hote.addEventListener(`touchmove`,this._surToucher,{passive:!1})}hostDisconnected(){this.hote.removeEventListener(`pointerdown`,this._surBas),this.hote.removeEventListener(`touchmove`,this._surToucher),this.annuler(),this._finIgnorerClic()}annuler(){this._etat.nom!==`repos`&&this._appliquer({type:`annule`})}_surBas=e=>{if(this._etat.nom!==`repos`||e.pointerType===`mouse`&&e.button!==0)return;let t=e.composedPath(),n=null;for(let e of t)if(e instanceof HTMLElement){if(e.matches(`button, a, input, select, textarea, [data-sans-glisser]`))return;if(e.dataset.carte!==void 0){n=e;break}}if(!n||!n.hasAttribute(`data-glisser`)||!n.dataset.ticket)return;this._ticket=n.dataset.ticket,this._couloir=n.dataset.couloir??``,this._carte=n,this._pointeurId=e.pointerId;let r=e.pointerType===`touch`?`doigt`:e.pointerType===`pen`?`stylet`:`souris`;this._dernier={x:e.clientX,y:e.clientY},this._ecouter(!0),this._appliquer({type:`bas`,x:e.clientX,y:e.clientY,pointeur:r})};_surDeplace=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`deplace`,x:e.clientX,y:e.clientY}))};_surHaut=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`haut`,x:e.clientX,y:e.clientY}))};_surAnnule=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&this._appliquer({type:`annule`})};_surTouche=e=>{e.key===`Escape`&&this._appliquer({type:`echap`})};_surToucher=e=>{this._etat.nom===`glisse`&&e.cancelable&&e.preventDefault()};_avalerClic=e=>{let t=this._ticketClicIgnore;e.composedPath().some(e=>e instanceof HTMLElement&&e.dataset.carte!==void 0&&e.dataset.ticket===t)&&(e.stopPropagation(),e.preventDefault(),this._finIgnorerClic())};_ignorerProchainClic(e){this._finIgnorerClic(),this._ticketClicIgnore=e,window.addEventListener(`click`,this._avalerClic,{capture:!0}),this._clicIgnore=setTimeout(()=>this._finIgnorerClic(),400)}_finIgnorerClic(){window.removeEventListener(`click`,this._avalerClic,{capture:!0}),this._ticketClicIgnore=null,this._clicIgnore!==null&&(clearTimeout(this._clicIgnore),this._clicIgnore=null)}_surMenu=e=>{this._etat.nom!==`repos`&&e.preventDefault()};_ecouter(e){let t=e?`addEventListener`:`removeEventListener`;window[t](`pointermove`,this._surDeplace),window[t](`pointerup`,this._surHaut),window[t](`pointercancel`,this._surAnnule),window[t](`keydown`,this._surTouche),window[t](`contextmenu`,this._surMenu)}_appliquer(e){let{etat:t,effet:n}=Ca(this._etat,e);this._etat=t;let r=this._ticket;switch(n){case`armer_minuterie`:this._minuterie=setTimeout(()=>{this._minuterie=null,this._appliquer({type:`minuterie`})},300);break;case`demarrer`:this._demarrer();break;case`suivre`:this._suivre();break;case`clic`:this._terminer(),r&&this.options.surClic(r);break;case`deposer`:{let e=xa(this._zones,this._dernier.x,this._dernier.y,this._couloir);this._terminer(),r&&this.options.surDepot(r,e);break}case`retour`:case`abandon`:this._terminer()}}_relever(){let e=this.options.racine(),t=this._ticket;this._zones=!e||!t?[]:[...e.querySelectorAll(`[data-zone]`)].map(e=>{let n={statut:e.dataset.statut,couloir:e.dataset.couloir??``,onglet:e.hasAttribute(`data-onglet`)};return{id:e.dataset.zone??``,...n,autorisee:this.options.autorisee(t,n),rect:Ta(e.getBoundingClientRect()),cartes:[...e.querySelectorAll(`[data-carte]`)].filter(e=>e.dataset.ticket!==t).map(e=>({id:e.dataset.ticket??``,rect:Ta(e.getBoundingClientRect())}))}})}_demarrer(){let e=this._carte;if(!e||!this._ticket)return;this._relever();let t=e.getBoundingClientRect();this._decalage={x:this._dernier.x-t.left,y:this._dernier.y-t.top};try{this._pointeurId!==null&&e.setPointerCapture(this._pointeurId)}catch{}let n=e.cloneNode(!0);if(n.removeAttribute(`data-carte`),n.removeAttribute(`data-glisser`),n.removeAttribute(`tabindex`),n.removeAttribute(`id`),n.classList.add(`fantome`),n.setAttribute(`aria-hidden`,`true`),Object.assign(n.style,{position:`fixed`,left:`0px`,top:`0px`,width:`${t.width}px`,pointerEvents:`none`,zIndex:`1000`}),(this.options.racine()?.querySelector(`[data-fantome]`)??null??e.parentElement)?.appendChild(n),this._fantome=n,this._placerFantome(),typeof navigator<`u`&&typeof navigator.vibrate==`function`)try{navigator.vibrate(15)}catch{}this.options.surDebut(this._ticket,this._couloir,this._zones.filter(e=>!e.autorisee||!e.onglet&&e.couloir!==this._couloir).map(e=>e.id)),this._suivre()}_placerFantome(){if(!this._fantome)return;let e=this._dernier.x-this._decalage.x,t=this._dernier.y-this._decalage.y;this._fantome.style.transform=`translate(${e}px, ${t}px) rotate(1.5deg)`}_suivre(){this._placerFantome();let e=xa(this._zones,this._dernier.x,this._dernier.y,this._couloir);this.options.surSurvol(e?{zoneId:e.zone.id,index:e.index}:null),this._preparerDefilement()}_preparerDefilement(){let e=this.options.racine(),{x:t,y:n}=this._dernier;if(this._defilement=null,e){for(let r of e.querySelectorAll(`[data-defile]`)){let e=r.getBoundingClientRect();if(t<e.left||t>e.right||n<e.top||n>e.bottom)continue;let i=0,a=0;if(r.scrollWidth>r.clientWidth&&(t<e.left+48?i=-12:t>e.right-48&&(i=wa)),r.scrollHeight>r.clientHeight&&(n<e.top+48?a=-12:n>e.bottom-48&&(a=wa)),i||a){this._defilement={el:r,dx:i,dy:a};break}}this._defilement&&this._animation===null&&typeof requestAnimationFrame==`function`&&(this._animation=requestAnimationFrame(this._defiler))}}_defiler=()=>{this._animation=null;let e=this._defilement;e&&this._etat.nom===`glisse`&&(e.el.scrollBy(e.dx,e.dy),this._relever(),this._suivre())};_terminer(){let e=this._fantome!==null;if(this._minuterie!==null&&(clearTimeout(this._minuterie),this._minuterie=null),this._animation!==null&&typeof cancelAnimationFrame==`function`&&cancelAnimationFrame(this._animation),this._animation=null,this._defilement=null,this._ecouter(!1),this._fantome?.remove(),this._fantome=null,this._carte&&this._pointeurId!==null)try{this._carte.releasePointerCapture(this._pointeurId)}catch{}this._carte=null,this._pointeurId=null,this._zones=[],this._etat=$,e&&(this._ticket&&this._ignorerProchainClic(this._ticket),this.options.surFin()),this._ticket=null}},Da=1,Oa=700;function ka(e){try{return new URL(e).searchParams.get(`v`)}catch{return null}}var Aa=ka(import.meta.url);function ja(){try{return typeof localStorage>`u`?null:localStorage}catch{return null}}var Ma=class extends D{static styles=ir;static properties={narrow:{type:Boolean},panel:{attribute:!1},route:{attribute:!1},_etat:{state:!0},_etatClient:{state:!0},_vue:{state:!0},_bandeau:{state:!0},_courante:{state:!0},_notifications:{state:!0},_apercu:{state:!0},_attente:{state:!0},_confirmation:{state:!0},_menuVues:{state:!0},_vuesEnregistrees:{state:!0},_enfant:{state:!0},_maintenant:{state:!0},_onglet:{state:!0},_glisse:{state:!0},_largeurEtroite:{state:!0},_fiche:{state:!0},_ecran:{state:!0},_utilisateurs:{state:!0},_erreurComptes:{state:!0},_destinataires:{state:!0},_erreurDestinataires:{state:!0}};_cheminTraite=null;ouvrirIcones=!1;ouvrirParametres=``;versionModule=Aa;horloge=Le;_hass;_connexion=null;_client=null;_stockage=null;_chargementVues=Promise.resolve();_intervalle=null;_observateurTaille=null;_numeroNotification=0;_minuteriesNotifications=/* @__PURE__ */ new Map;_ecranPartage;_deplacements;_glisser;constructor(){if(super(),Object.prototype.hasOwnProperty.call(this,`hass`)){let e=this.hass;delete this.hass,this._hass=e}this.narrow=!1,this.panel=void 0,this.route=void 0,this._etat=null,this._etatClient=`arrete`,this._vue=null,this._bandeau=null,this._courante=null,this._notifications=[],this._apercu=null,this._attente=null,this._confirmation=null,this._menuVues=!1,this._vuesEnregistrees=[],this._enfant=null,this._maintenant=/* @__PURE__ */ new Date,this._onglet=`en_cours`,this._glisse=null,this._largeurEtroite=!1,this._fiche=null,this._ecran=`tableau`,this._utilisateurs=null,this._erreurComptes=!1,this._destinataires=null,this._erreurDestinataires=!1,this._ecranPartage=new _a(()=>this._retourSelecteur(),{setTimeout:(e,t)=>this.horloge.setTimeout(e,t),clearTimeout:e=>this.horloge.clearTimeout(e)}),this._deplacements=new ma(e=>this._exigerClient().deplacer(e.ticket,e.statut,e.ordre,e.attente),e=>this.notifier(e),()=>this.requestUpdate()),this._glisser=new Ea(this,{racine:()=>this.renderRoot,autorisee:(e,t)=>this._zoneAutorisee(e,t),surDebut:(e,t,n)=>{this._glisse={ticketId:e,couloir:t,zonesInterdites:new Set(n),cible:null}},surSurvol:e=>{let t=this._glisse;!t||t.cible?.zoneId===e?.zoneId&&t.cible?.index===e?.index||(this._glisse={...t,cible:e})},surDepot:(e,t)=>this._deposer(e,t),surFin:()=>{this._glisse=null},surClic:e=>this._ouvrirTicket(e)})}get hass(){return this._hass}set hass(e){this._hass=e,(e?.connection??null)!==this._connexion&&this.isConnected&&this._demarrerClient()}connectedCallback(){super.connectedCallback(),this._demarrerClient(),this._intervalle=setInterval(()=>{this._maintenant=/* @__PURE__ */ new Date},Ct);for(let e of[`pointerdown`,`keydown`,`wheel`,`touchstart`])this.addEventListener(e,this._surActivite,{passive:!0,capture:!0});typeof ResizeObserver<`u`&&(this._observateurTaille=new ResizeObserver(e=>{let t=e[0]?.contentRect.width??0;t>0&&(this._largeurEtroite=t<700)}),this._observateurTaille.observe(this))}disconnectedCallback(){super.disconnectedCallback(),this._arreterClient(),this._ecranPartage.oublier(),this._ecranPartage.arreter(),this._fermerNotifications(),this._intervalle!==null&&clearInterval(this._intervalle),this._intervalle=null;for(let e of[`pointerdown`,`keydown`,`wheel`,`touchstart`])this.removeEventListener(e,this._surActivite,{capture:!0});this._observateurTaille?.disconnect(),this._observateurTaille=null}_surActivite=()=>{this._ecranPartage.activite()};_exigerClient(){if(!this._client)throw{code:3,message:O.erreurs.connexionPerdue};return this._client}_arreterClient(){this._connexion?.removeEventListener(`ready`,this._surPret),this._client?.arreter(),this._client=null,this._connexion=null}_demarrerClient(){let e=this._hass?.connection??null;if(e===this._connexion&&this._client||(this._arreterClient(),!e))return;this._connexion=e;let t={surEtat:e=>this._surEtatClient(e),surInstantane:e=>this._surInstantane(e),surChangements:e=>this._surChangements(e),surMoi:e=>this._surMoi(e),surTicket:e=>this._majEtat(wr(this._exigerEtat(),e))};this._client=new We(e,t,this.horloge),this._client.auNomDe=this._enfant,this._client.demarrer(),this._stockage=new Pi(e,ja(),this.horloge),e.addEventListener(`ready`,this._surPret),this._chargerVues()}_surPret=()=>{this._chargerVues()};_chargerVues(){let e=this._stockage;e&&(this._chargementVues=this._chargementVues.then(async()=>{let t=await e.charger();this._stockage===e&&t&&(this._vuesEnregistrees=t)}))}async _vuesPretes(){return await this._chargementVues,this._stockage&&!this._stockage.charge&&(this._chargerVues(),await this._chargementVues),this._stockage?.charge??!1}_exigerEtat(){if(!this._etat)throw Error(`état absent`);return this._etat}_surEtatClient(e){this._etatClient=e,(e===`deconnecte`||e===`indisponible`||e===`session_expiree`)&&(this._deplacements.annulerSurcouches(),this._glisser.annuler(),this._attente=null,this._confirmation=null)}_surInstantane(e){let t=this._etat===null,n=Cr(e);if(t||this._vue===null){let e=Rr(n.moi,n);this._vue=e.vue,this._bandeau=e.bandeau}this._majEtat(n)}_surChangements(e){this._etat&&(this._majEtat(kr(this._etat,e)),this._ecran===`parametres`&&e.some(e=>e.collection===`ecrans`||e.collection===`membre`)&&this._chargerUtilisateurs(),this._ecran===`parametres`&&e.some(e=>e.collection===`membre`)&&this._chargerDestinataires())}_surMoi(e){this._etat&&this._majEtat(Ar(this._etat,e))}_majEtat(e){let t=this._etat;this._etat=e,t&&(t.moi.profil!==e.moi.profil||t.moi.membre_id!==e.moi.membre_id)&&(this._bandeau=Rr(e.moi,e).bandeau),e.moi.profil===`ecran`?this._ecranPartage.verifier(e):this._enfant&&this._ecranPartage.oublier();let n=this._glisse;if(n&&t){let r=t.tickets.get(n.ticketId),i=e.tickets.get(n.ticketId);(!i||r&&i.version!==r.version)&&(this._glisser.annuler(),this._glisse=null,this.notifier({titre:O.erreurs.conflitVersion,texte:O.erreurs.glissementAnnule}))}this._apercu&&!e.tickets.has(this._apercu)&&(this._apercu=null,this.notifier({titre:O.erreurs.introuvable,texte:O.apercu.disparu})),this._attente&&!e.tickets.has(this._attente.ticket.id)&&(this._attente=null),this._ecran===`parametres`&&!St(e.moi)&&(this._ecran=`tableau`,this.notifier({titre:O.erreurs.refusee,texte:O.parametres.refuses})),this._confirmation&&!e.tickets.has(this._confirmation.id)&&(this._confirmation=null),this._fiche&&!this._fichePermise(this._fiche,e)&&(this._fiche=null,this.notifier({titre:O.erreurs.refusee,texte:O.fiche.droitsChanges}))}_fichePermise(e,t){let n=this._acteur(t);return e.mode===`edition`?yt(n):bt(n)===(e.simplifie?`simplifie`:`complet`)}notifier(e){let t=++this._numeroNotification;this._notifications=[...this._notifications,{id:t,...e}],this._minuteriesNotifications.set(t,this.horloge.setTimeout(()=>this._fermerNotification(t),rt))}_fermerNotification(e){let t=this._minuteriesNotifications.get(e);t!==void 0&&this.horloge.clearTimeout(t),this._minuteriesNotifications.delete(e),this._notifications=this._notifications.filter(t=>t.id!==e)}_fermerNotifications(){for(let e of this._minuteriesNotifications.values())this.horloge.clearTimeout(e);this._minuteriesNotifications.clear(),this._notifications.length&&(this._notifications=[])}_choisirEnfant(e){this._ecranPartage.choisir(e),this._enfant=e,this._client&&(this._client.auNomDe=e);let t=this._etat;this._vue=Fr(t?Lr(t)?.id??null:null),this._courante=null}_retourSelecteur(){this._enfant=null,this._client&&(this._client.auNomDe=null),this._glisser.annuler(),this._glisse=null,this._apercu=null,this._attente=null,this._confirmation=null,this._menuVues=!1,this._fiche=null,this._fermerNotifications()}_etroit(){return this.narrow||this._largeurEtroite}_acteur(e){return st(e.moi,this._enfant)}_actif(e,t){return this._etatClient===`abonne`&&e.protocole===1&&!ct(t)}_contexte(e){let t=this._acteur(e);return{etat:{...e,tickets:ha(e.tickets,this._deplacements.surcouches)},acteur:t,actif:this._actif(e,t),maintenant:this._maintenant,enEnvoi:this._deplacements.enEnvoi,glisse:this._glisse,etroit:this._etroit(),action:e=>this._agir(e)}}_ticketServeur(e){return this._etat?.tickets.get(e)}_ouvrirTicket(e){let t=this._etat;t&&t.tickets.has(e)&&(yt(this._acteur(t))?this._fiche={mode:`edition`,ticketId:e}:this._apercu=e)}_ouvrirCreation(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(!xt(n,t,[e]).length)return;let r=this._vue,i=r?.type===`projet`?r.projets?.[0]??null:null;this._fiche={mode:`creation`,statut:e,projet:Yt(t,i),simplifie:bt(n)===`simplifie`}}_fermerFiche(e){this._fiche===e&&(this._fiche=null,e.mode===`edition`&&this.updateComplete.then(()=>{this.renderRoot.querySelector(`[data-carte][data-ticket="${e.ticketId}"]`)?.focus()}))}_apiFiche(){let e=()=>this._exigerClient();return{creer:t=>e().creer(t),modifier:(t,n,r)=>e().modifier(t,n,r),valider:(t,n)=>e().valider(t,n),ecarter:t=>e().ecarter(t),archiver:t=>e().archiver(t),supprimer:t=>e().supprimer(t),creerRecurrence:t=>e().creerRecurrence(t),modifierRecurrence:(t,n,r)=>e().modifierRecurrence(t,n,r),activerRecurrence:(t,n,r)=>e().activerRecurrence(t,n,r),apercuRecurrence:t=>e().apercuRecurrence(t)}}_apercuRegle(e){return this._exigerClient().apercuRecurrence({recurrence_id:e,nombre:1})}_ouvrirCarteDepuisParametres(e){this._ecran=`tableau`,this._ouvrirTicket(e)}_ouvrirParametres(){this._ecran=`parametres`,this._fiche=null,this._apercu=null,this._chargerUtilisateurs(),this._chargerDestinataires()}async _chargerDestinataires(){let e=this._client;if(e)try{this._destinataires=await e.destinatairesNotifications(),this._erreurDestinataires=!1}catch{this._erreurDestinataires=!0}}async _testerNotification(e){let t=await this._exigerClient().testerNotification(e);return this._chargerDestinataires(),t}willUpdate(e){super.willUpdate(e),(e.has(`route`)||e.has(`_etat`))&&this._traiterLien()}_traiterLien(){let e=this.route,t=e?.path??``,n=/^\/ticket\/([^/?#]+)\/?$/.exec(t);if(!n){this._cheminTraite=null;return}if(t===this._cheminTraite||!this._etat)return;this._cheminTraite=t;let r=n[1];try{r=decodeURIComponent(r)}catch{}this._etat.tickets.has(r)?(this._ecran=`tableau`,this._fiche=null,this._apercu=r):this.notifier({titre:O.erreurs.introuvable,texte:O.lien.absent}),this._revenirAuPrefixe(e?.prefix)}_revenirAuPrefixe(e){let t=e||`/kanban-familial`;try{history.replaceState(history.state,``,t)}catch{}window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:!0},bubbles:!0,composed:!0}))}async _chargerUtilisateurs(){let e=this._client;if(!e)return null;try{let t=await e.lecture(`utilisateurs`);return this._utilisateurs=t?.utilisateurs??[],this._erreurComptes=!1,this._utilisateurs}catch{return this._erreurComptes=!0,null}}_agir(e){switch(e.type){case`apercu`:this._ouvrirTicket(e.ticketId);return;case`creer`:this._ouvrirCreation(e.statut);return;case`vue`:this._vue=e.vue,this._courante=null;return;case`onglet-mobile`:this._onglet=e.statut;return}let t=this._ticketServeur(e.ticketId);if(!t||!this._client)return;let n=this._client;switch(e.type){case`prendre`:this._deplacements.action(t.id,()=>n.prendre(t));return;case`rendre`:this._deplacements.action(t.id,()=>n.rendre(t));return;case`valider`:this._deplacements.action(t.id,()=>n.valider(t));return;case`ecarter`:this._confirmation=t;return;case`deplacer`:this._demanderDeplacement(t,e.statut,void 0);return}}_demanderDeplacement(e,t,n){t===`en_attente`&&e.statut!==`en_attente`?this._attente={ticket:e,statut:t,ordre:n}:this._deplacements.deplacer({ticket:e,statut:t,ordre:n})}_validerAttente(e){let t=this._attente;this._attente=null,t&&this._deplacements.deplacer({...t,attente:e})}_confirmerEcart(){let e=this._confirmation;this._confirmation=null;let t=this._client;e&&t&&this._deplacements.action(e.id,()=>t.ecarter(e))}_zoneAutorisee(e,t){let n=this._etat,r=this._ticketServeur(e);if(!n||!r)return!1;let i=this._acteur(n);return this._actif(n,i)?t.statut===r.statut?R(i,r,r.statut):R(i,r,t.statut)&&!ft(i,r,t.statut,n):!1}_deposer(e,t){let n=this._etat,r=this._ticketServeur(e);if(!t||!n||!r)return;let i=ha(n.tickets,this._deplacements.surcouches),a=t.zone.statut,o,s=t.index;if(t.zone.onglet){if(a!==r.statut){this._demanderDeplacement(r,a,void 0);return}o=this._ticketsColonneAffichee(a).filter(e=>e.id!==r.id),s=o.length}else o=t.zone.cartes.map(e=>i.get(e.id)).filter(e=>e!==void 0&&e.id!==r.id);if(a===r.statut&&o.filter(e=>jr(e,r)<0).length===s)return;let c=va(o.map(e=>e.ordre),s);this._demanderDeplacement(r,a,c)}_ticketsColonneAffichee(e){let t=this._etat,n=this._vue;return!t||!n?[]:Hr({...t,tickets:ha(t.tickets,this._deplacements.surcouches)},n,this._maintenant).filter(t=>t.statut===e).sort(jr)}_choisirOnglet(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(e.startsWith(`enr:`)){this._ouvrirVueEnregistree(e.slice(4));return}let r;r=e===`globale`?Mr():e===`projet`?Nr(X(t)[0]?.id??null):e===`mes-taches`&&n.membreId||n.membreId&&!n.ecranPartage?Pr(n.membreId):Fr(Lr(t)?.id??ri(t)[0]?.id??null),this._vue=r,this._courante=null}_ouvrirVueEnregistree(e){let t=this._etat,n=this._vuesEnregistrees.find(t=>t.id===e);t&&n&&(this._vue=Ni(n,t),this._vue.type===`projet`&&!this._vue.projets&&(this._vue={...this._vue,projets:X(t)[0]?[X(t)[0].id]:null}),this._courante=e,this._menuVues=!1)}async _sauverVues(e){let t=this._stockage,n=!1;if(await this._vuesPretes()&&t&&this._stockage===t){let r=this._vuesEnregistrees,i=e(r);this._vuesEnregistrees=i,n=await t.enregistrer(i),!n&&this._vuesEnregistrees===i&&(this._vuesEnregistrees=r)}return n?null:(this._menuVues||this.notifier({titre:O.erreurs.erreur,texte:O.vues.nonEnregistree}),O.vues.nonEnregistree)}async _enregistrerVue(e){let t=this._vue;if(!t)return null;if(!await this._vuesPretes())return O.vues.nonEnregistree;let n=ki(e,this._vuesEnregistrees);if(n)return n;let r=ji(e,t),i=await this._sauverVues(e=>[...e,r]);return i||(this._courante=r.id),i}_epinglerVue(e){return this._sauverVues(t=>t.map(t=>t.id===e?{...t,epinglee:!t.epinglee}:t))}async _supprimerVue(e){let t=await this._sauverVues(t=>t.filter(t=>t.id!==e));return!t&&this._courante===e&&(this._courante=null),t}_bandeaux(e,t){let n=this.panel?.config?.version;return x`${n&&this.versionModule&&n!==this.versionModule?x`<div class="bandeau alerte" role="status">
          ${O.bandeaux.nouvelleVersion}
          <button type="button" class="bouton primaire" @click=${()=>location.reload()}>
            ${O.bandeaux.recharger}
          </button>
        </div>`:C}
    ${e.protocole===1?C:x`<div class="bandeau erreur" role="status">${O.bandeaux.protocole}</div>`}
    ${t.profil===`lecteur`?x`<div class="bandeau" role="status">
          ${e.moi.membre_archive?O.bandeaux.lectureSeuleArchive:O.bandeaux.lectureSeule}
        </div>`:C}
    ${this._bandeau===`sans_membre`&&t.profil===`parent`&&!t.membreId?x`<div class="bandeau" role="status">${O.bandeaux.sansMembre}</div>`:C}`}_vueGlobale(e,t,n){let{etat:r}=e,i=t.regroupement===`projet`?Wr(n,r):t.regroupement===`personne`?Kr(n,r,{membres:Y(t,r),garderVides:!1,complets:!0}):null;return x`<kf-barre-filtres
        .ctx=${e}
        .vue=${t}
        .compteur=${ei(n.length,r.reglages)}
      ></kf-barre-filtres>
      <kf-tableau .ctx=${e} .tickets=${n} .couloirs=${i}></kf-tableau>`}_contenu(e,t){let n=zr(e.etat,e.maintenant),r=Hr(e.etat,t,e.maintenant);return e.etroit?x`<kf-mobile
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
        .onglet=${this._onglet}
      ></kf-mobile>`:t.type===`projet`?x`<kf-vue-projet .ctx=${e} .vue=${t} .visibles=${n} .tickets=${r}></kf-vue-projet>`:t.type===`personne`?x`<kf-vue-personne
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
      ></kf-vue-personne>`:this._vueGlobale(e,t,r)}_dialogues(e){let t=this._apercu?e.etat.tickets.get(this._apercu):void 0,n=this._fiche;return x`${n?x`<kf-fiche
          .ctx=${e}
          .demande=${n}
          .ticket=${n.mode===`edition`?this._etat?.tickets.get(n.ticketId):void 0}
          .simplifie=${n.mode===`creation`&&n.simplifie}
          .aujourdhui=${Et(this._maintenant)}
          .ouvrirIcones=${this.ouvrirIcones}
          .api=${this._apiFiche()}
          .surFermer=${()=>this._fermerFiche(n)}
        ></kf-fiche>`:C}
    ${t?x`<kf-apercu
          .ctx=${e}
          .ticket=${t}
          .lireRegle=${e=>this._apercuRegle(e)}
          .surFermer=${()=>this._apercu=null}
        ></kf-apercu>`:C}
    ${this._attente?x`<kf-dialogue-attente
          .ticket=${this._attente.ticket}
          .aujourdhui=${Et(this._maintenant)}
          .surValider=${e=>this._validerAttente(e)}
          .surAnnuler=${()=>this._attente=null}
        ></kf-dialogue-attente>`:C}
    ${this._confirmation?x`<kf-confirmation
          .titreTicket=${this._confirmation.titre}
          .surConfirmer=${()=>this._confirmerEcart()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation>`:C}
    ${this._menuVues?x`<kf-menu-vues
          .vues=${this._vuesEnregistrees.filter(t=>Mi(t,e.etat))}
          .surEnregistrer=${e=>this._enregistrerVue(e)}
          .surOuvrir=${e=>this._ouvrirVueEnregistree(e)}
          .surEpingler=${e=>this._epinglerVue(e)}
          .surSupprimer=${e=>this._supprimerVue(e)}
          .surFermer=${()=>this._menuVues=!1}
        ></kf-menu-vues>`:C}`}_notificationsHtml(){return x`<kf-notifications
      .notifications=${this._notifications}
      .surFermer=${e=>this._fermerNotification(e)}
    ></kf-notifications>`}render(){let e=this._etroit(),t=this._etat,n=`panneau ${e?`etroit`:``} ${this._etatClient===`abonne`?``:`hors-ligne`}`;if(!t){let t=this._etatClient===`indisponible`?O.etat.nonCharge:this._etatClient===`session_expiree`?O.etat.sessionExpiree:O.etat.chargement;return x`<div class=${n}>
        <kf-entete .etroit=${e} .etatClient=${this._etatClient}></kf-entete>
        <p class="message-central" role="status">${t}</p>
        ${this._notificationsHtml()}
      </div>`}let r=this._contexte(t),i=r.acteur,a=t.moi.profil===`ecran`,o=this._enfant?t.membres.get(this._enfant)??null:null,s=a&&![...t.membres.values()].some(e=>e.role===`enfant`&&!e.archive),c=a&&!this._enfant&&!s,l=s&&!this._enfant?Mr():this._vue??Mr(),u=this._ecran===`parametres`&&St(t.moi);return x`<div class=${n}>
      <kf-entete
        .ctx=${r}
        .vue=${c||u?null:l}
        .epinglees=${this._vuesEnregistrees.filter(e=>e.epinglee&&Mi(e,t))}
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
        .creation=${c||u?``:bt(i)??``}
        .parametres=${St(t.moi)&&!u}
        .surCreer=${()=>this._ouvrirCreation(i.profil===`parent`?`a_faire`:`idee`)}
        .surParametres=${()=>this._ouvrirParametres()}
      ></kf-entete>
      ${this._bandeaux(t,i)}
      <div class="contenu">
        ${u?x`<kf-parametres
              .ctx=${r}
              .utilisateurs=${this._utilisateurs}
              .erreurComptes=${this._erreurComptes}
              .destinataires=${this._destinataires}
              .erreurDestinataires=${this._erreurDestinataires}
              .tester=${e=>this._testerNotification(e)}
              .personnes=${Ji(this._hass?.states)}
              .etats=${this._hass?.states??null}
              .appel=${(e,t)=>this._exigerClient().appel(e,t)}
              .lireComptes=${()=>this._chargerUtilisateurs()}
              .ouvrirCarte=${e=>this._ouvrirCarteDepuisParametres(e)}
              .ouvrir=${this.ouvrirParametres}
              .surRetour=${()=>this._ecran=`tableau`}
            ></kf-parametres>`:c?x`<kf-qui-es-tu .etat=${t} .surChoisir=${e=>this._choisirEnfant(e)}></kf-qui-es-tu>`:x`${s?x`<div class="bandeau alerte" role="status">${O.ecran.aucunEnfant}</div>`:C}
              ${this._contenu(r,l)}`}
      </div>
      ${c||u?C:this._dialogues(r)}
      ${this._notificationsHtml()}
      <div data-fantome></div>
    </div>`}};P(`kanban-familial-panel`,Ma);export{Ma as KanbanFamilialPanel,Oa as LARGEUR_ETROITE_PX,Da as PROTOCOLE,ka as lireVersionModule};