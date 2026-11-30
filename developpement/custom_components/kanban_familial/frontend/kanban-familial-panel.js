var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=/* @__PURE__ */ new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,h=globalThis,ee=h.trustedTypes,te=ee?ee.emptyScript:``,ne=h.reactiveElementPolyfillSupport,g=(e,t)=>e,re={toAttribute(e,t){switch(t){case Boolean:e=e?te:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},ie=(e,t)=>!l(e,t),ae={attribute:!0,type:String,converter:re,reflect:!1,useDefault:!1,hasChanged:ie};Symbol.metadata??=Symbol(`metadata`),h.litPropertyMetadata??=/* @__PURE__ */ new WeakMap;var _=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=ae){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??ae}static _$Ei(){if(this.hasOwnProperty(g(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(g(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(g(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=/* @__PURE__ */ new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=/* @__PURE__ */ new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=/* @__PURE__ */ new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=/* @__PURE__ */ new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?re:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?re:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??ie)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=/* @__PURE__ */ new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=/* @__PURE__ */ new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=/* @__PURE__ */ new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};_.elementStyles=[],_.shadowRootOptions={mode:`open`},_[g(`elementProperties`)]=/* @__PURE__ */ new Map,_[g(`finalized`)]=/* @__PURE__ */ new Map,ne?.({ReactiveElement:_}),(h.reactiveElementVersions??=[]).push(`2.1.2`);var oe=globalThis,se=e=>e,ce=oe.trustedTypes,le=ce?ce.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,ue=`$lit$`,v=`lit$${Math.random().toFixed(9).slice(2)}$`,de=`?`+v,fe=`<${de}>`,y=document,b=()=>y.createComment(``),x=e=>e===null||typeof e!=`object`&&typeof e!=`function`,pe=Array.isArray,me=e=>pe(e)||typeof e?.[Symbol.iterator]==`function`,he=`[ 	
\f\r]`,S=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ge=/-->/g,_e=/>/g,C=RegExp(`>|${he}(?:([^\\s"'>=/]+)(${he}*=${he}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),ve=/'/g,ye=/"/g,be=/^(?:script|style|textarea|title)$/i,w=(e=>(t,...n)=>({_$litType$:e,strings:t,values:n}))(1),T=Symbol.for(`lit-noChange`),E=Symbol.for(`lit-nothing`),xe=/* @__PURE__ */ new WeakMap,D=y.createTreeWalker(y,129);function Se(e,t){if(!pe(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return le===void 0?t:le.createHTML(t)}var Ce=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=S;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===S?c[1]===`!--`?o=ge:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=C):(be.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=C):o=_e:o===C?c[0]===`>`?(o=i??S,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?C:c[3]===`"`?ye:ve):o===ye||o===ve?o=C:o===ge||o===_e?o=S:(o=C,i=void 0);let d=o===C&&e[t+1].startsWith(`/>`)?` `:``;a+=o===S?n+fe:l>=0?(r.push(s),n.slice(0,l)+ue+n.slice(l)+v+d):n+v+(l===-2?t:d)}return[Se(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},we=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=Ce(t,n);if(this.el=e.createElement(l,r),D.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=D.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(ue)){let t=u[o++],n=i.getAttribute(e).split(v),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?Oe:r[1]===`?`?ke:r[1]===`@`?Ae:De}),i.removeAttribute(e)}else e.startsWith(v)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(be.test(i.tagName)){let e=i.textContent.split(v),t=e.length-1;if(t>0){i.textContent=ce?ce.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],b()),D.nextNode(),c.push({type:2,index:++a});i.append(e[t],b())}}}else if(i.nodeType===8){if(i.data===de)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(v,e+1))!==-1;)c.push({type:7,index:a}),e+=v.length-1}}a++}}static createElement(e,t){let n=y.createElement(`template`);return n.innerHTML=e,n}};function O(e,t,n=e,r){if(t===T)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=x(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=O(e,i._$AS(e,t.values),i,r)),t}var Te=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??y).importNode(t,!0);D.currentNode=r;let i=D.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new Ee(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new je(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=D.nextNode(),a++)}return D.currentNode=y,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},Ee=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=E,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=O(this,e,t),x(e)?e===E||e==null||e===``?(this._$AH!==E&&this._$AR(),this._$AH=E):e!==this._$AH&&e!==T&&this._(e):e._$litType$===void 0?e.nodeType===void 0?me(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==E&&x(this._$AH)?this._$AA.nextSibling.data=e:this.T(y.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=we.createElement(Se(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new Te(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=xe.get(e.strings);return t===void 0&&xe.set(e.strings,t=new we(e)),t}k(t){pe(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(b()),this.O(b()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=se(e).nextSibling;se(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},De=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=E,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(/* @__PURE__ */ new String),this.strings=n):this._$AH=E}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=O(this,e,t,0),a=!x(e)||e!==this._$AH&&e!==T,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=O(this,r[n+o],t,o),s===T&&(s=this._$AH[o]),a||=!x(s)||s!==this._$AH[o],s===E?e=E:e!==E&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===E?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},Oe=class extends De{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===E?void 0:e}},ke=class extends De{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==E)}},Ae=class extends De{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=O(this,e,t,0)??E)===T)return;let n=this._$AH,r=e===E&&n!==E||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==E&&(n===E||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},je=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){O(this,e)}},Me={M:ue,P:v,A:de,C:1,L:Ce,R:Te,D:me,V:O,I:Ee,H:De,N:ke,U:Ae,B:Oe,F:je};(0,oe.litHtmlPolyfillSupport)?.(we,Ee),(oe.litHtmlVersions??=[]).push(`3.3.3`);var Ne=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new Ee(t.insertBefore(b(),e),e,void 0,n??{})}return i._$AI(e),i},Pe=globalThis,k=class extends _{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ne(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return T}};k._$litElement$=!0,k.finalized=!0,Pe.litElementHydrateSupport?.({LitElement:k}),(0,Pe.litElementPolyfillSupport)?.({LitElement:k}),(Pe.litElementVersions??=[]).push(`4.2.2`);var Fe={setTimeout:(e,t)=>setTimeout(e,t),clearTimeout:e=>clearTimeout(e)},A={titre:`Kanban familial`,colonnes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`En attente`,fait:`Fait`},colonnesCourtes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`Attente`,fait:`Fait`},indications:{idee:`à valider`},vues:{globale:`Globale`,projet:`Par projet`,personne:`Par personne`,mesTaches:`Mes tâches`,menu:`Vues`,choisir:`Vue affichée`,enregistrer:`Enregistrer la vue actuelle…`,nom:`Nom de la vue`,valider:`Enregistrer`,ouvrir:`Ouvrir`,epingler:`Épingler`,desepingler:`Désépingler`,supprimer:`Supprimer`,aucune:`Aucune vue enregistrée.`,nomVide:`Donnez un nom à la vue.`,nomLong:`40 caractères au plus.`,tropDeVues:`20 vues au plus : supprimez-en une d'abord.`,nonEnregistree:`Vue non enregistrée.`,fermer:`Fermer`},filtres:{groupe:`Filtres`,projets:`Projets`,personnes:`Personnes`,toutLeMonde:`Tout le monde`,regrouper:`Regrouper`,aucun:`Aucun`,projet:`Projet`,personne:`Personne`,rechercher:`Rechercher un ticket`,afficher:`Afficher`,tousLesProjets:`Tous les projets`,couloirs:`Couloirs`,parPersonne:`Par personne`},carte:{prioritaire:`Prioritaire`,enRetard:`En retard`,aPrendre:`à prendre`,proposeePar:e=>`Proposée par ${e}`,ideeProposee:`Idée proposée`,relance:e=>`relance le ${e}`,aRelancer:e=>`à relancer depuis le ${e}`,faitLe:e=>`fait le ${e}`,avec:e=>`avec ${e}`,plus:e=>`+${e}`,projetInconnu:`Projet inconnu`,archive:`archivé`,envoi:`Envoi…`,ouvrir:e=>`${e} : ouvrir l'aperçu`},actions:{prendre:`Je m'en occupe`,prendreEcran:`C'est moi !`,rendre:`Je le rends`,rendreEcran:`Pas moi`,valider:`Valider`,ecarter:`Écarter`,go:`Go`,goLong:`Commencer`,fini:`Fini`,finiLong:`Marquer comme fait`,deplacerVers:`Déplacer vers…`,fermer:`Fermer`,annuler:`Annuler`},confirmation:{titre:`Écarter cette idée ?`,texte:`Elle sera archivée.`},attente:{titre:e=>`Mettre en attente : ${e}`,motif:`Motif`,exemple:`Plombier le 4 déc.`,relance:`Relancer le`,valider:`Mettre en attente`,motifObligatoire:`Le motif est obligatoire.`},apercu:{titre:`Aperçu du ticket`,projet:`Projet`,statut:`Statut`,assignes:`Responsables`,groupe:`Groupe`,priorite:`Priorité`,echeance:`Échéance`,attente:`En attente`,relance:`Relance`,etiquettes:`Étiquettes`,description:`Description`,creePar:e=>`Créé par ${e}`,creeParAutomatisation:`Créé par une automatisation`,aRelancer:`à relancer`,creeLe:e=>`Créé le ${e}`,majLe:e=>`Modifié le ${e}`,faitLe:e=>`Fait le ${e}`,priorites:{basse:`Basse`,normale:`Normale`,haute:`Haute`},groupeAPrendre:e=>`${e} · à prendre`,personne:`Personne`,disparu:`Ce ticket n'est plus sur le tableau.`},personne:{aPrendre:e=>`À prendre par le groupe ${e}`,aPrendreAide:`Le premier qui clique en devient responsable.`,aValider:`À valider`,rienAValider:`Rien à valider.`,ideeDe:e=>/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Idée d'${e}`:`Idée de ${e}`,enCours:(e,t)=>`${e} en cours sur ${t}`,resume:(e,t,n)=>`${e} en cours · ${t} à faire · ${n} en attente`,aPrendreCouloir:e=>`${e} · à prendre`,sansResponsable:`Sans responsable`},projet:{onglets:`Projet affiché`,resume:(e,t)=>`${e} ticket${e>1?`s`:``} · ${t} idée${t>1?`s`:``} à valider`,avancement:`Avancement`,faits:(e,t)=>`${e} / ${t} faits`,aucun:`Aucun projet.`},mobile:{menu:`Menu de Home Assistant`,colonnes:`Colonnes`,vide:`Rien ici pour l'instant.`},compteur:(e,t)=>`${e} ticket${e>1?`s`:``} · Fait : ${t}`,faitsRecents:e=>`${e} derniers jours`,faitsTous:`tous`,indicationFait:e=>`${e} jours`,etat:{chargement:`Chargement du tableau…`,deconnecte:`Connexion perdue · reconnexion…`,indisponible:`Kanban indisponible`,nonCharge:`Le Kanban familial n'est pas chargé dans Home Assistant.`,sessionExpiree:`Session expirée : rechargez la page.`},bandeaux:{lectureSeule:`Lecture seule : votre compte n'est lié à aucun membre.`,lectureSeuleArchive:`Lecture seule : votre membre est archivé ; un parent peut le réactiver.`,sansMembre:`Vous n'êtes lié à aucun membre : « Mes tâches » n'est pas disponible.`,nouvelleVersion:`Une nouvelle version du Kanban est disponible.`,recharger:`Recharger`,protocole:`Version du serveur incompatible : rechargez la page.`},ecran:{quiEsTu:`Qui es-tu ?`,note:`Écran partagé : ce que tu fais ensuite est noté à ton nom.`,taches:e=>`${e} tâche${e>1?`s`:``}`,aucunEnfant:`Aucun enfant n'est encore enregistré. Un parent peut en ajouter dans les Paramètres.`,tuEs:e=>`Tu es ${e}`,pasMoi:`Ce n'est pas moi`},erreurs:{refusee:`Action refusée`,limite:`Limite atteinte`,conflitVersion:`Ticket modifié ailleurs`,conflitVersionTexte:`Ce ticket vient d'être modifié sur un autre écran. Il a été remis à jour : recommencez si besoin.`,impossible:`Action impossible`,introuvable:`Introuvable`,indisponible:`Kanban indisponible`,connexionPerdue:`Connexion perdue`,deplacementPerdu:`Le déplacement n'a pas été enregistré.`,actionPerdue:`L'action n'a pas été enregistrée.`,erreur:`Erreur`,inattendue:`Erreur inattendue.`,glissementAnnule:`Ce ticket vient d'être modifié sur un autre écran.`,limiteMessage:e=>`Limite atteinte : ${e} ticket${e>1?`s`:``} en cours au maximum.`},notifications:{fermer:`Fermer le message`,region:`Messages`},archives:{mot:`archivé`,mention:e=>`${e} (archivé)`},natures:{obligatoire:`Obligatoire`,coup_de_main:`Coup de main`,coupDeMainEtoile:`Coup de main ★`,choisiParUnParent:`choisie par un parent`,etoile:`Coup de main`,etoileTitre:`Coup de main : rapporte une étoile à l'enfant qui le finit`},creation:{nouveauTicket:`Nouveau ticket`,jaiUneIdee:`J'ai une idée`,plusColonne:e=>`Nouveau ticket dans ${e}`,ideeColonne:`Proposer une idée`,flottant:`Nouveau ticket`},fiche:{titreFiche:`Ticket`,fermer:`Fermer la fiche`,titre:`Titre`,titreExemple:`Réparer la fuite du lavabo`,colonne:`Colonne`,motif:`En attente de quoi ? (obligatoire)`,motifExemple:`Plombier le 4 décembre`,relance:`Relancer le`,assignes:`Assigné à`,ouGroupe:`ou un groupe`,projet:`Projet`,archive:`archivé`,echeance:`Échéance`,heure:`Heure`,priorite:`Priorité`,nature:`Nature`,natureAide:`seul un coup de main rapporte une étoile à l'enfant qui le finit`,natureProjet:(e,t)=>`Prérempli avec celle du projet (${e} : ${t.toLowerCase()}). Réservé aux parents.`,natureIdee:`Valeur du projet, appliquée à la validation. Réservé aux parents.`,natureTicket:`Réservé aux parents.`,picto:`Picto`,pictoAide:`facultatif : à côté du titre sur les cartes, en grand en mode enfants`,chercherIcone:`Chercher une icône`,aucun:`Aucun`,pictoChoisi:`Picto du ticket`,pictoActuel:e=>`Picto actuel : ${e}`,repeter:`Répéter`,uneFois:`Une fois`,bientot:`bientôt`,repeterAide:`Chaque jour, chaque semaine, chaque mois, à tour de rôle…`,description:`Description`,ecrire:`Écrire`,apercu:`Aperçu`,apercuVide:`Rien à afficher.`,etiquettes:`Étiquettes`,ajouterEtiquette:`+ Ajouter`,nouvelleEtiquette:`Nouvelle étiquette`,retirerEtiquette:e=>`Retirer l'étiquette ${e}`,historique:(e,t,n,r=!1)=>`${e?`Créé par ${e} le ${t}`:r?`Créé par une automatisation le ${t}`:`Créé le ${t}`} · Modifié le ${n}`,enregistrer:`Enregistrer`,annuler:`Annuler`,supprimer:`Supprimer`,archiver:`Archiver`,valider:`Valider`,ecarter:`Écarter`,envoi:`Envoi…`,modifieAilleurs:`Ce ticket vient d'être modifié sur un autre écran.`,nonEnregistre:`Vos changements n'ont pas été enregistrés.`,recharger:`Recharger`,votreTexte:`Votre texte (à recopier si besoin)`,disparu:`Ce ticket n'est plus sur le tableau.`,connexionPerdue:`Connexion perdue : le ticket n'a pas été enregistré.`,droitsChanges:`Vos droits ont changé : la fiche s'est fermée sans rien enregistrer.`,choixIdee:`Ce que tu proposes`,cestUneIdee:`C'est une idée`,jeMenOccupe:`Je m'en occupe`,ideePartie:`Ton idée est partie ! Un parent va la regarder.`,ticketCree:`C'est noté !`,confirmer:{ecarter:`Écarter cette idée ? Elle sera archivée.`,archiver:`Archiver ce ticket ? Il quitte le tableau et reste dans l'historique.`,supprimer:`Supprimer définitivement ce ticket ? Préférez Archiver pour garder l'historique.`,boutonEcarter:`Écarter`,boutonArchiver:`Archiver`,boutonSupprimer:`Supprimer définitivement`,abandonner:`Abandonner les changements ?`,boutonAbandonner:`Abandonner`},erreurs:{titreVide:`Le titre est obligatoire.`,motifVide:`Le motif est obligatoire en attente.`,heureSansDate:`Une heure demande une date.`,picto:`Un seul émoji, ou une icône mdi:nom.`,projetVide:`Choisissez un projet.`,tropLong:e=>`${e} caractères au plus.`,tropEtiquettes:e=>`${e} étiquettes au plus.`,etiquetteLongue:e=>`${e} caractères au plus par étiquette.`}},icones:{titre:`Chercher une icône`,recherche:`Rechercher (balai, dents, chien…)`,aucune:`Aucune icône trouvée.`,utiliser:e=>`Utiliser ${e}`,picker:`Toutes les icônes de Home Assistant`},parametres:{entree:`Paramètres`,titre:`Paramètres du Kanban`,reserve:`Réservé aux parents`,retour:`← Tableau`,archiver:`Archiver`,reactiver:`Réactiver`,ouvertsAReassigner:`Tickets ouverts à réassigner ou à finir :`,etAutres:e=>`… et ${e} autre${e>1?`s`:``}`,archives:{titre:`Archivés`,membres:`Membres`,groupes:`Groupes`,aide:`Un membre ou un groupe archivé n'apparaît plus dans les choix. Son historique reste.`,reactiverNom:e=>`Réactiver ${e}`,afficher:`Afficher les archivés`,masquer:`Masquer les archivés`},refuses:`Paramètres réservés aux parents.`,chargement:`Chargement des comptes…`,erreurComptes:`Impossible de lire les comptes Home Assistant.`,enregistrer:`Enregistrer`,annuler:`Annuler`,supprimer:`Supprimer`,modifier:`Modifier`,nomVide:`Le nom est obligatoire.`,membres:{titre:`Membres`,ajouter:`+ Ajouter un membre`,nouveau:`Nouveau membre`,prenom:`Prénom`,prenomVide:`Le prénom est obligatoire.`,role:`Rôle`,parent:`Parent`,enfant:`Enfant`,couleur:`Couleur`,couleurLibre:`Autre couleur`,avatar:`Avatar`,initiales:`Initiales`,avatarActuel:`Avatar actuel`,kawaii:`Avatars kawaii`,kawaiiAide:`Le choix d'avatars illustrés arrive bientôt.`,personne:`Personne Home Assistant`,aucune:`Aucune`,personneTexte:`person.nom (facultatif)`,compte:`Compte Home Assistant`,aucunCompte:`Aucun`,sansCompte:`Pas de compte, utilise la tablette`,enfantSansCompte:`Les enfants n'ont pas de compte : ils utilisent l'écran partagé.`,delier:`Délier`,lieA:e=>`Lié au compte ${e}`,soiMeme:`C'est votre membre : rôle, compte et suppression sont bloqués.`,historique:`A un historique : archivez-le plutôt.`,historiqueAide:`Archivez-le plutôt : il disparaît des choix, son historique reste et vous pourrez le réactiver.`,confirmerArchivage:e=>`Archiver ${e} ? Ce membre disparaît des choix et ses capteurs sont retirés. Son historique reste ; vous pourrez le réactiver.`,soiArchiver:`C'est votre membre : vous ne pouvez pas l'archiver.`,confirmerSuppression:e=>`Supprimer ${e} ?`,modifierNom:e=>`Modifier ${e}`,telephones:e=>`Notifications : ${e} téléphone${e>1?`s`:``}`,aucunTelephone:`Notifications : aucun téléphone`,raisons:{ecran:`écran partagé`,desactive:`désactivé`,lie:`déjà lié à un membre`,inexistant:`inexistant`}},groupes:{titre:`Groupes`,creer:`+ Créer un groupe`,nom:`Nom`,membres:`Membres`,regles:{parent:`automatique : rôle Parent`,enfant:`automatique : rôle Enfant`,tous:`automatique`,libre:`choisis`},parDefaut:`Groupe par défaut : seul son nom se change.`,confirmerSuppression:e=>`Supprimer le groupe ${e} ?`,refusAide:`Réassignez ses tickets, ou archivez le groupe.`,confirmerArchivage:e=>`Archiver le groupe ${e} ? Il disparaît des choix ; ses membres ne changent pas. Vous pourrez le réactiver.`,modifierNom:e=>`Modifier le groupe ${e}`},projets:{titre:`Projets`,nouveau:`+ Nouveau projet`,nom:`Nom`,icone:`Icône`,couleur:`Couleur`,ouverts:e=>`${e} ouvert${e>1?`s`:``}`,archive:`archivé`,natureParDefaut:`Tâches par défaut`,natureLibelle:e=>`Nature par défaut des tâches du projet ${e}`,note:`La nature par défaut préremplit chaque nouveau ticket du projet ; un parent peut la changer ticket par ticket. Seuls les coups de main rapportent des étoiles aux enfants.`,archiver:`Archiver`,desarchiver:`Désarchiver`,archiverPlutot:`Archiver ce projet`,entite:e=>`Liste Home Assistant : ${e}`,confirmerSuppression:e=>`Supprimer le projet ${e} ?`,modifierNom:e=>`Modifier le projet ${e}`},options:{titre:`Options`,ecrans:`Écrans partagés`,comptesDeclares:`Comptes déclarés`,aucunCompte:`Aucun compte disponible.`,compteEcran:`écran partagé · droits d'un enfant`,compteLecteur:`non administrateur · lecture seule`,nonConforme:e=>`non conforme : ${e}`,raisons:{inexistant:`inexistant`,desactive:`désactivé`,systeme:`compte système`,admin:`administrateur`,lie:`lié à un membre`},confirmerAjout:e=>`Déclarer ${e} écran partagé ? Il aura les droits d'un enfant et agira au nom de l'enfant choisi.`,confirmerRetrait:e=>`Retirer ${e} des écrans partagés ? Il ne pourra plus que lire le tableau.`,confirmerRetraitAdmin:e=>`Retirer ${e} des écrans partagés ? Il retrouvera les droits d'un parent (administrateur Home Assistant).`,confirmerRetraitLie:(e,t)=>`Retirer ${e} des écrans partagés ? Il retrouvera les droits de ${t}.`,confirmer:`Confirmer`,droits:`Droits`,droitsTexte:`Ceux d'un enfant : proposer une idée, prendre et déplacer ses tickets.`,quiAgit:`Qui agit`,quiAgitTexte:`L'enfant qui touche son avatar (« C'est moi »). C'est son nom qui reste dans l'historique.`,rappel:`Seuls les parents ont un compte Home Assistant. Tout parent gère les membres, groupes, projets et réglages, même s'il n'est pas administrateur de Home Assistant. Un administrateur non lié à un membre est traité comme un parent ; tout autre compte non lié ne peut que lire.`,enfantsCreent:`Les enfants créent des tickets directement`,enfantsCreentAide:`Désactivé par défaut : leurs ajouts arrivent dans Idées.`,faitsVisibles:`Tickets faits visibles pendant`,faitsVisiblesAide:`Puis ils passent dans l'historique.`,faitsTousVisibles:`Les tickets faits restent visibles.`,jours:`jours`,limite:`Limite d'en-cours des enfants`,limiteAide:`Pour les enfants seulement. Un parent peut la dépasser.`,parEnfant:`par enfant`,borne:(e,t)=>`Entre ${e} et ${t}.`},notifications:{titre:`Notifications aux parents`,companion:`sur l'app Companion`,famille:`Pour toute la famille`,parents:`Pour chaque parent`,types:{assignation:{libelle:`Un ticket confié à un parent`,aide:`Ou un ticket de son groupe, s'il n'est encore à personne.`,court:`Confié`},fait_enfant:{libelle:`Un enfant a fini une tâche`,aide:`Les parents sont prévenus, sauf celui qui l'a passée en Fait.`,court:`Fini`},idee:{libelle:`Une idée attend d'être validée`,aide:`Le lien ouvre l'idée : la valider ou l'écarter.`,court:`Idée`},relance:{libelle:`Relance d'un ticket en attente`,aide:`Le jour de sa date de relance, à 8 h.`,court:`Relance`}},telephones:e=>`${e} téléphone${e>1?`s`:``}`,sansLien:`sans lien vers le ticket`,aucunTelephone:`Aucun téléphone trouvé : renseignez sa personne (person.*) dans sa fiche, ou liez son compte, puis installez l'app Companion.`,chargement:`Recherche des téléphones…`,erreurLecture:`Impossible de lire les téléphones des parents.`,coupeFamille:`coupé pour toute la famille`,choixDe:e=>`Notifications de ${e}`,caseDe:(e,t)=>`${e} : ${t}`,tester:`Envoyer un test`,testerDe:e=>`Envoyer un test à ${e}`,envoi:`Envoi…`,testEnvoye:e=>`Test envoyé à ${e} téléphone${e>1?`s`:``}.`,testErreur:e=>`Échec de l'envoi : ${e}.`,aucunParent:`Aucun parent actif.`}},lien:{absent:`Ce ticket n'est plus sur le tableau.`}};function Ie(e,t){if(e&&typeof e==`object`&&t in e)return e[t]}function Le(e){return e&&typeof e==`object`&&`error`in e?e.error:void 0}function j(e){if(typeof e==`number`)return e;for(let t of[e,Le(e)]){let e=Ie(t,`code`);if(typeof e==`string`||typeof e==`number`)return e}}function Re(e){for(let t of[e,Le(e)]){let e=Ie(t,`champs`);if(Array.isArray(e))return e.filter(e=>typeof e==`string`)}return[]}function ze(e){for(let t of[e,Le(e)]){let e=Ie(t,`message`);if(typeof e==`string`&&e.trim())return e}}function Be(e,t=!0){let n=j(e),r=ze(e),i=A.erreurs;switch(n){case`unauthorized`:case`invalid_format`:return{titre:i.refusee,texte:r??i.inattendue};case`limite_en_cours`:return{titre:i.limite,texte:r??i.inattendue};case`version_conflict`:return{titre:i.conflitVersion,texte:i.conflitVersionTexte};case`conflict`:return{titre:i.impossible,texte:r??i.inattendue};case`not_found`:return{titre:i.introuvable,texte:r??i.inattendue};case`not_loaded`:return{titre:i.indisponible,texte:A.etat.nonCharge};case 3:return{titre:i.connexionPerdue,texte:t?i.deplacementPerdu:i.actionPerdue};default:return{titre:i.erreur,texte:r??i.inattendue}}}var M=`kanban_familial`,Ve=[1e3,2e3,5e3,1e4,3e4],He=class{connexion;observateur;horloge;_etat=`arrete`;_desabonner=null;_generation=0;_essais=0;_minuterie=null;auNomDe=null;_surPret=()=>this._pret();_surDeconnecte=()=>this._deconnecte();_surErreurReconnexion=()=>this._sessionExpiree();constructor(e,t,n=Fe){this.connexion=e,this.observateur=t,this.horloge=n}get etat(){return this._etat}demarrer(){this._etat===`arrete`&&(this.connexion.addEventListener(`ready`,this._surPret),this.connexion.addEventListener(`disconnected`,this._surDeconnecte),this.connexion.addEventListener(`reconnect-error`,this._surErreurReconnexion),this._essais=0,this._abonner())}arreter(){if(this._etat===`arrete`)return;this.connexion.removeEventListener(`ready`,this._surPret),this.connexion.removeEventListener(`disconnected`,this._surDeconnecte),this.connexion.removeEventListener(`reconnect-error`,this._surErreurReconnexion),this._annulerMinuterie(),this._generation+=1;let e=this._desabonner;this._desabonner=null,e&&e().catch(()=>void 0),this._changerEtat(`arrete`)}_changerEtat(e){this._etat!==e&&(this._etat=e,this.observateur.surEtat(e))}async _abonner(){this._annulerMinuterie();let e=++this._generation;this._desabonner=null,this._etat!==`deconnecte`&&this._etat!==`indisponible`&&this._changerEtat(`connexion`);try{let t=await this.connexion.subscribeMessage(t=>{e===this._generation&&this._recevoir(t)},{type:`${M}/subscribe`},{resubscribe:!1});if(e!==this._generation){t().catch(()=>void 0);return}this._desabonner=t}catch(t){if(e!==this._generation)return;let n=j(t);if(n===3){this._changerEtat(`deconnecte`);return}n===`not_loaded`&&this._changerEtat(`indisponible`),this._planifier()}}_recevoir(e){switch(e.type){case`instantane`:{let{type:t,...n}=e;this._essais=0,this.observateur.surInstantane(n),this._changerEtat(`abonne`);break}case`changements`:this.observateur.surChangements(e.changements),e.changements.some(e=>e.collection===`membre`||e.collection===`ecrans`)&&this._relireMoi();break;case`fin`:this._generation+=1,this._desabonner?.().catch(()=>void 0),this._desabonner=null,this._changerEtat(`indisponible`),this._planifier()}}async _relireMoi(){try{let e=await this.connexion.sendMessagePromise({type:`${M}/tableau`});e?.moi&&this._etat!==`arrete`&&this.observateur.surMoi(e.moi)}catch{}}_planifier(){this._annulerMinuterie();let e=Ve[Math.min(this._essais,Ve.length-1)];this._essais+=1,this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this._abonner()},e)}_annulerMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}_pret(){this._etat!==`arrete`&&this._etat!==`session_expiree`&&(this._essais=0,this._abonner())}_deconnecte(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`deconnecte`))}_sessionExpiree(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`session_expiree`))}async appel(e,t={}){let n={type:`${M}/${e}`,...t};return this.auNomDe&&(n.au_nom_de=this.auNomDe),this.connexion.sendMessagePromise(n)}lecture(e){return this.connexion.sendMessagePromise({type:`${M}/${e}`})}async commande(e,t){let n=await this.appel(e,t);return n?.ticket&&this.observateur.surTicket(n.ticket),n?.ticket}creer(e){return this.commande(`ticket/creer`,e)}modifier(e,t,n){return this.commande(`ticket/modifier`,{ticket_id:e,version:t,...n})}archiver(e){return this.commande(`ticket/archiver`,{ticket_id:e.id,version:e.version})}async supprimer(e){await this.appel(`ticket/supprimer`,{ticket_id:e.id,version:e.version})}deplacer(e,t,n,r){let i={ticket_id:e.id,version:e.version,statut:t};return n!==void 0&&(i.ordre=n),r!==void 0&&(i.attente=r),this.commande(`ticket/deplacer`,i)}prendre(e){return this.commande(`ticket/prendre`,{ticket_id:e.id,version:e.version})}rendre(e){return this.commande(`ticket/rendre`,{ticket_id:e.id,version:e.version})}valider(e,t){let n={ticket_id:e.id,version:e.version};return t!==void 0&&(n.nature=t),this.commande(`ticket/valider`,n)}ecarter(e){return this.commande(`ticket/ecarter`,{ticket_id:e.id,version:e.version})}async archiverMembre(e,t=!0){await this.appel(`membre/archiver`,{membre_id:e,archive:t})}async archiverGroupe(e,t=!0){await this.appel(`groupe/archiver`,{groupe_id:e,archive:t})}async destinatairesNotifications(){return(await this.lecture(`notifications/destinataires`))?.destinataires??[]}testerNotification(e){return this.connexion.sendMessagePromise({type:`${M}/notifications/tester`,membre_id:e})}},N={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Ue=e=>(...t)=>({_$litDirective$:e,values:t}),We=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},{I:Ge}=Me,Ke=e=>e,qe=e=>e.strings===void 0,Je=()=>document.createComment(``),P=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new Ge(r.insertBefore(Je(),i),r.insertBefore(Je(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=Ke(e).nextSibling;Ke(r).insertBefore(e,i),e=t}}}return n},F=(e,t,n=e)=>(e._$AI(t,n),e),Ye={},Xe=(e,t=Ye)=>e._$AH=t,Ze=e=>e._$AH,Qe=e=>{e._$AR(),e._$AA.remove()},$e=(e,t,n)=>{let r=/* @__PURE__ */ new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},I=Ue(class extends We{constructor(e){if(super(e),e.type!==N.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=Ze(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=F(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=F(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=F(i[d],a[m]),P(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=F(i[f],a[p]),P(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=$e(o,p,m),u=$e(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=P(e,i[d]);F(t,a[p]),c[p]=t}else c[p]=F(n,a[p]),P(e,i[d],n),i[t]=null;p++}else Qe(i[f]),f--}else Qe(i[d]),d++;for(;p<=m;){let t=P(e,c[m+1]);F(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&Qe(e)}return this.ut=o,Xe(e,c),T}});function L(e,t){customElements.get(e)||customElements.define(e,t)}var R=class extends k{createRenderRoot(){return this}},et=8e3;L(`kf-notifications`,class extends R{static properties={notifications:{attribute:!1}};surFermer=()=>void 0;constructor(){super(),this.notifications=[]}render(){return w`<div class="notifications" role="alert" aria-live="assertive" aria-label=${A.notifications.region}>
      ${I(this.notifications,e=>e.id,e=>w`<div class="notification">
          <span class="texte"><strong>${e.titre}</strong><span>${e.texte}</span></span>
          <button
            type="button"
            class="bouton-icone"
            aria-label=${A.notifications.fermer}
            @click=${()=>this.surFermer(e.id)}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
            </svg>
          </button>
        </div>`)}
    </div>`}});var tt=`important`,nt=` !`+tt,z=Ue(class extends We{constructor(e){if(super(e),e.type!==N.ATTRIBUTE||e.name!==`style`||e.strings?.length>2)throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.")}render(e){return Object.keys(e).reduce((t,n)=>{let r=e[n];return r==null?t:t+`${n=n.includes(`-`)?n:n.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g,`-$&`).toLowerCase()}:${r};`},``)}update(e,[t]){let{style:n}=e.element;if(this.ft===void 0)return this.ft=new Set(Object.keys(t)),this.render(t);for(let e of this.ft)t[e]??(this.ft.delete(e),e.includes(`-`)?n.removeProperty(e):n[e]=null);for(let e in t){let r=t[e];if(r!=null){this.ft.add(e);let t=typeof r==`string`&&r.endsWith(nt);e.includes(`-`)||t?n.setProperty(e,t?r.slice(0,-11):r,t?tt:``):n[e]=r}}return T}}),B=[`idee`,`a_faire`,`en_cours`,`en_attente`,`fait`],rt=[`assignation`,`fait_enfant`,`idee`,`relance`];function it(e,t){return e.profil===`ecran`?t?{profil:`enfant`,membreId:t,ecranPartage:!0}:{profil:`ecran`,membreId:null,ecranPartage:!1}:{profil:e.profil,membreId:e.membre_id,ecranPartage:!1}}function at(e){return e.profil===`lecteur`||e.profil===`ecran`}var ot=[`a_faire`,`en_cours`,`en_attente`,`fait`];function V(e,t,n){return e.profil===`parent`?!0:e.profil!==`enfant`||!e.membreId?!1:t.assignes.includes(e.membreId)&&ot.includes(t.statut)&&ot.includes(n)}function st(e,t){let n=0;for(let r of e.tickets.values())r.statut===`en_cours`&&r.assignes.includes(t)&&(n+=1);return n}function ct(e,t){return e.profil!==`enfant`||!e.membreId||!t.reglages.limite_en_cours_active?!1:st(t,e.membreId)>=t.reglages.limite_en_cours}function lt(e,t,n,r){return n!==`en_cours`||t.statut===`en_cours`?!1:ct(e,r)}var ut=[`a_faire`,`en_cours`,`en_attente`];function dt(e,t,n){if(e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId||!t.groupe||t.assignes.length>0||!ut.includes(t.statut))return!1;let r=n.groupes.get(t.groupe);return!(!r||r.archive||!r.membres.includes(e.membreId)||t.statut===`en_cours`&&ct(e,n))}function ft(e,t){return e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId?!1:t.groupe!==null&&t.pris_par===e.membreId&&t.assignes.length===1&&t.assignes[0]===e.membreId&&t.statut===`a_faire`}function pt(e,t){return e.profil===`parent`&&t.statut===`idee`}var mt=pt;function ht(e,t,n,r){return r.filter(r=>r!==t.statut&&V(e,t,r)&&!lt(e,t,r,n))}function gt(e){return e.profil===`parent`}function _t(e){return e.profil===`parent`?`complet`:e.profil===`enfant`&&e.membreId?`simplifie`:null}function vt(e,t,n){let r=_t(e);return r===`complet`?[...n]:r===`simplifie`?n.filter(e=>e===`idee`||e===`a_faire`&&t.reglages.enfants_creent_directement):[]}function yt(e){return e.administration&&e.profil===`parent`}var bt=3e5,xt=864e5,St=e=>String(e).padStart(2,`0`);function H(e){return`${e.getFullYear()}-${St(e.getMonth()+1)}-${St(e.getDate())}`}function Ct(e){return`${St(e.getHours())}:${St(e.getMinutes())}`}function wt(e){let[t,n,r]=e.split(`-`).map(Number);return new Date(t,(n??1)-1,r??1)}function Tt(e,t){return Math.round((wt(t).getTime()-wt(e).getTime())/xt)}function Et(e,t){if(e.statut===`fait`||!e.echeance)return!1;let n=H(t);return e.echeance.date<n?!0:e.echeance.date>n?!1:e.echeance.heure!==null&&e.echeance.heure<Ct(t)}var Dt=new Intl.DateTimeFormat(`fr-FR`,{weekday:`long`}),Ot=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`short`}),kt=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`long`,year:`numeric`});function U(e){return Ot.format(wt(e.slice(0,10)))}function At(e){return Ot.format(new Date(e))}function jt(e){return kt.format(new Date(e))}function Mt(e,t){let n=Tt(H(t),e);return n===0?`aujourd'hui`:n===1?`demain`:n===-1?`hier`:n>1&&n<=6?Dt.format(wt(e)):U(e)}function Nt(e,t){let n=Mt(e.date,t);return e.heure?`${n} à ${e.heure}`:n}function Pt(e,t){return e.statut!==`en_attente`||!e.attente?.relance_le?!1:!!e.attente.relance_faite||e.attente.relance_le<=H(t)}function Ft(e,t,n,r){if(!n||e.statut!==`fait`||!e.fait_le)return!1;let i=new Date(e.fait_le).getTime();return!Number.isNaN(i)&&t.getTime()-i>r*xt}var It=/^mdi:[a-z0-9-]+$/,Lt=`\\p{Extended_Pictographic}[\\uFE0E\\uFE0F]?[\\u{1F3FB}-\\u{1F3FF}]?(?:[\\u{E0020}-\\u{E007E}]+\\u{E007F})?`,Rt=RegExp(`^(?:${Lt}(?:\\u200D${Lt})*|[\\u{1F1E6}-\\u{1F1FF}]{2}|[0-9#*]\\uFE0F?\\u20E3)$`,`u`);function zt(e){let t=Intl.Segmenter;return t?[...new t(`fr`,{granularity:`grapheme`}).segment(e)].length:+!!e}function Bt(e){return typeof e==`string`?It.test(e)?!0:[...e].length<=32&&Rt.test(e)&&zt(e)===1:!1}function Vt(e){return!e||!Bt(e)?null:e.startsWith(`mdi:`)?`mdi`:`emoji`}function Ht(e){return It.test(e)}var W={idee:`#7650c4`,a_faire:`#56636f`,en_cours:`#b56f00`,en_attente:`#c0375b`,fait:`#21804a`},Ut=/^#[0-9a-fA-F]{6}$/;function G(e){return e&&Ut.test(e)?e:`#8d99a6`}var Wt=o`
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
  .ligne-repeter {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .bouton.repeter[aria-disabled="true"] {
    opacity: 0.6;
    cursor: not-allowed;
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
  .kawaii {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border-radius: 12px;
    border: 1px dashed var(--kf-bordure);
    opacity: 0.75;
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
`;function Gt(e){if(e&&!e.open){if(typeof e.showModal==`function`)try{e.showModal();return}catch{}e.setAttribute(`open`,``)}}function Kt(e){return e.target instanceof HTMLDialogElement}L(`kf-icone`,class extends R{static properties={icone:{type:String},repli:{type:String}};constructor(){super(),this.icone=``,this.repli=``}render(){return this.icone&&customElements.get(`ha-icon`)?w`<ha-icon .icon=${this.icone}></ha-icon>`:this.repli?w`<span aria-hidden="true">${this.repli}</span>`:E}});var qt=/^(?:https:\/\/|\/local\/|\/api\/image\/)[^\s"'<>\\()]+$/;function Jt(e){return e.trim().split(/\s+/).filter(Boolean).slice(0,2).map(e=>[...e][0]?.toUpperCase()??``).join(``)}L(`kf-avatar`,class extends R{static properties={membre:{attribute:!1},taille:{type:Number},pointille:{type:Boolean},texte:{type:String}};constructor(){super(),this.membre=null,this.taille=28,this.pointille=!1,this.texte=``}render(){let e=this.membre,t=`${this.taille}px`,n=`${Math.max(10,Math.round(this.taille*.38))}px`;if(!e)return w`<span
        class="avatar ${this.pointille?`pointille`:``}"
        style=${z({width:t,height:t,fontSize:n})}
        aria-hidden="true"
        >${this.texte}</span
      >`;let r=G(e.couleur),i=z({width:t,height:t,fontSize:n,background:`color-mix(in srgb, ${r} 22%, var(--kf-surface))`,boxShadow:`0 0 0 1.5px ${r}`,color:`var(--kf-texte)`}),a=e.avatar??``,o;return o=qt.test(a)&&!a.split(/[?#]/)[0].split(`/`).includes(`..`)?w`<img src=${a} alt="" loading="lazy" />`:a.startsWith(`mdi:`)?w`<kf-icone .icone=${a} .repli=${Jt(e.prenom)}></kf-icone>`:Jt(e.prenom),w`<span class="avatar" style=${i} title=${e.prenom} aria-hidden="true"
      >${o}</span
    >`}});var Yt=/[.,;:!?]+$/,Xt=[{re:/`([^`\n]+)`/,creer:e=>({t:`code`,v:e[1]})},{re:/\[([^\]\n]+)\]\((https:\/\/[^\s)<>"']+)\)/,creer:e=>({t:`lien`,href:e[2],enfants:K(e[1])})},{re:/\*\*([^*\n]+?)\*\*/,creer:e=>({t:`gras`,enfants:K(e[1])})},{re:/\*([^*\n]+)\*/,creer:e=>({t:`italique`,enfants:K(e[1])})},{re:/(?<![\p{L}\p{N}_])_([^_\n]+)_(?![\p{L}\p{N}_])/u,creer:e=>({t:`italique`,enfants:K(e[1])})},{re:/https:\/\/[^\s<>"'()]+/,creer:e=>({t:`lien`,href:e[0],enfants:[{t:`texte`,v:e[0]}]})}];function Zt(e){return e?[{t:`texte`,v:e}]:[]}function K(e){let t=null;for(let n of Xt){let r=n.re.exec(e);if(!r)continue;let i=r[0].length,a=n.creer(r);if(a.t===`lien`&&a.enfants.length===1&&a.enfants[0].t===`texte`&&a.href===r[0]){let e=r[0].replace(Yt,``);i=e.length,a={t:`lien`,href:e,enfants:[{t:`texte`,v:e}]}}(!t||r.index<t.index)&&(t={index:r.index,fin:r.index+i,noeud:a})}return t?[...Zt(e.slice(0,t.index)),t.noeud,...K(e.slice(t.fin))]:Zt(e)}var Qt=/^(#{1,3})\s+(.*)$/,$t=/^\s*[-*]\s+(.*)$/,en=/^\s*\d{1,3}[.)]\s+(.*)$/,tn=/^\[([ xX])\]\s+(.*)$/;function nn(e){let t=[],n=[],r=null,i=()=>{if(!n.length)return;let e=[];n.forEach((t,n)=>{n>0&&e.push({t:`saut`}),e.push(...K(t))}),t.push({t:`paragraphe`,enfants:e}),n=[]},a=()=>{r&&t.push({t:`liste`,...r}),r=null};for(let o of e.replace(/\r\n?/g,`
`).split(`
`)){let e=o.trimEnd();if(!e.trim()){i(),a();continue}let s=Qt.exec(e);if(s){i(),a(),t.push({t:`titre`,niveau:s[1].length,enfants:K(s[2])});continue}let c=$t.exec(e),l=c?null:en.exec(e);if(c||l){i();let e=!!l;r&&r.ordonnee!==e&&a(),r||={ordonnee:e,elements:[]};let t=(c??l)?.[1]??``,n=e?null:tn.exec(t);r.elements.push(n?{coche:n[1]!==` `,enfants:K(n[2])}:{coche:null,enfants:K(t)})}else a(),n.push(e)}return i(),a(),t}function q(e){return w`${e.map(e=>{switch(e.t){case`texte`:return e.v;case`saut`:return w`<br />`;case`gras`:return w`<strong>${q(e.enfants)}</strong>`;case`italique`:return w`<em>${q(e.enfants)}</em>`;case`code`:return w`<code>${e.v}</code>`;case`lien`:return w`<a href=${e.href} target="_blank" rel="noopener noreferrer">${q(e.enfants)}</a>`}})}`}function rn(e){switch(e.t){case`paragraphe`:return w`<p>${q(e.enfants)}</p>`;case`titre`:return w`<p class="md-titre md-titre-${e.niveau}"><strong>${q(e.enfants)}</strong></p>`;case`liste`:{let t=e.elements.map(e=>w`<li class=${e.coche===null?``:`case`}>
          ${e.coche===null?E:w`<span class="md-case" role="img" aria-label=${e.coche?`fait`:`à faire`}
                >${e.coche?`☑`:`☐`}</span
              >`}${q(e.enfants)}
        </li>`);return e.ordonnee?w`<ol>${t}</ol>`:w`<ul>${t}</ul>`}}}L(`kf-markdown`,class extends R{static properties={texte:{type:String}};constructor(){super(),this.texte=``}render(){return w`<div class="markdown">${nn(this.texte??``).map(rn)}</div>`}}),L(`kf-apercu`,class extends R{static properties={ctx:{attribute:!1},ticket:{attribute:!1}};surFermer=()=>void 0;firstUpdated(){Gt(this.querySelector(`dialog`)),this.querySelector(`button.fermer`)?.focus()}_fermer=e=>{e?.preventDefault(),this.surFermer()};_actions(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket;if(!n)return E;let a=r.has(i.id),o=ht(t,i,e,B),s=t.ecranPartage,c=[];return dt(t,i,e)&&c.push(w`<button
        type="button"
        class="bouton primaire"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`prendre`,ticketId:i.id})}
      >
        ${s?A.actions.prendreEcran:A.actions.prendre}
      </button>`),ft(t,i)&&c.push(w`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`rendre`,ticketId:i.id})}
      >
        ${s?A.actions.rendreEcran:A.actions.rendre}
      </button>`),pt(t,i)&&c.push(w`<button
        type="button"
        class="bouton succes"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id})}
      >
        ${A.actions.valider}
      </button>`),mt(t,i)&&c.push(w`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
      >
        ${A.actions.ecarter}
      </button>`),w`${o.length?w`<div role="group" aria-label=${A.actions.deplacerVers} class="deplacer-vers">
            <span class="etiquette-filtre">${A.actions.deplacerVers}</span>
            <div class="groupe-puces">
              ${o.map(e=>w`<button
                  type="button"
                  class="puce"
                  data-statut=${e}
                  ?disabled=${a}
                  @click=${()=>this.ctx.action({type:`deplacer`,ticketId:i.id,statut:e})}
                >
                  <span class="pastille" style=${z({background:W[e]})}></span>${A.colonnes[e]}
                </button>`)}
            </div>
          </div>`:E}
      ${c.length?w`<div class="boutons" style="justify-content:flex-start">${c}</div>`:E}`}render(){let{etat:e,maintenant:t}=this.ctx,n=this.ticket,r=e.projets.get(n.projet),i=n.groupe?e.groupes.get(n.groupe):void 0,a=n.cree_par?e.membres.get(n.cree_par):void 0,o=Et(n,t),s=Vt(n.picto),c=this.ctx.acteur.profil===`parent`;return w`<dialog
      class=${this.ctx.etroit?`plein-ecran`:``}
      aria-labelledby="kf-titre-apercu"
      @cancel=${this._fermer}
      @click=${e=>Kt(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-apercu">
          ${s===`emoji`?w`<span class="picto" aria-hidden="true">${n.picto}</span>`:s===`mdi`&&n.picto?w`<kf-icone class="picto" .icone=${n.picto} .repli=${n.picto.slice(4)}></kf-icone>`:E}${n.titre}
        </h2>
        <dl class="champs-apercu">
          <dt>${A.apercu.projet}</dt>
          <dd>
            <span class="pastille" style=${z({background:G(r?.couleur)})}></span>
            ${r?.nom??A.carte.projetInconnu}
          </dd>
          <dt>${A.apercu.statut}</dt>
          <dd>
            <span class="pastille" style=${z({background:W[n.statut]})}></span>
            ${A.colonnes[n.statut]}
          </dd>
          <dt>${n.assignes.length||!i?A.apercu.assignes:A.apercu.groupe}</dt>
          <dd class="assignes">
            ${n.assignes.length?n.assignes.map(t=>{let n=e.membres.get(t);return w`<span class="qui" style="font-size:14px"
                    ><kf-avatar .membre=${n} .taille=${24}></kf-avatar>${n?.prenom??`?`}</span
                  >`}):n.groupe?A.apercu.groupeAPrendre(i?.nom??n.groupe):A.apercu.personne}
          </dd>
          <dt>${A.fiche.nature}</dt>
          <dd class="nature-apercu">
            ${n.nature===`coup_de_main`?A.natures.coupDeMainEtoile:A.natures.obligatoire}
            ${c?E:w`<span class="mention">· ${A.natures.choisiParUnParent}</span>`}
          </dd>
          <dt>${A.apercu.priorite}</dt>
          <dd>
            ${A.apercu.priorites[n.priorite]}
            ${n.priorite===`haute`?w`<span class="prioritaire">${A.carte.prioritaire}</span>`:E}
          </dd>
          ${n.echeance?w`<dt>${A.apercu.echeance}</dt>
                <dd class=${o?`echeance en-retard`:``}>
                  ${Nt(n.echeance,t)}
                  ${o?w`· ${A.carte.enRetard}`:E}
                </dd>`:E}
          ${n.attente?w`<dt>${A.apercu.attente}</dt>
                <dd>${n.attente.motif}</dd>
                ${n.attente.relance_le?w`<dt>${A.apercu.relance}</dt>
                      <dd class=${Pt(n,t)?`relance-echue`:``}>
                        ${U(n.attente.relance_le)}
                        ${Pt(n,t)?w`· ${A.apercu.aRelancer}`:E}
                      </dd>`:E}`:E}
          ${n.etiquettes.length?w`<dt>${A.apercu.etiquettes}</dt>
                <dd>${n.etiquettes.map(e=>w`<span class="groupe-a-prendre">${e}</span>`)}</dd>`:E}
        </dl>
        ${n.description?w`<div>
              <span class="etiquette-filtre">${A.apercu.description}</span>
              <div class="description"><kf-markdown .texte=${n.description}></kf-markdown></div>
            </div>`:E}
        <div class="historique">
          ${a?n.statut===`idee`?w`${A.carte.proposeePar(a.prenom)} · `:w`${A.apercu.creePar(a.prenom)} · `:n.cree_par_systeme?w`<span class="cree-par-automatisation">${A.apercu.creeParAutomatisation}</span> · `:E}
          ${A.apercu.creeLe(jt(n.cree_le))} ·
          ${A.apercu.majLe(jt(n.maj_le))}
          ${n.statut===`fait`&&n.fait_le?w` · ${A.apercu.faitLe(jt(n.fait_le))}`:E}
        </div>
        ${this._actions()}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${A.actions.fermer}</button>
        </div>
      </div>
    </dialog>`}});function an(e){return new Map(e.map(e=>[e.id,e]))}function on(e){return{protocole:e.protocole,moi:e.moi,reglages:e.reglages,membres:an(e.membres),groupes:an(e.groupes),projets:an(e.projets),tickets:an(e.tickets),pierresTombales:/* @__PURE__ */ new Map}}function sn(e,t){let n=e.tickets.get(t.id);if(t.archive_le)return n&&n.version>t.version?e:cn(e,t.id,t.version);if(n&&n.version>=t.version)return e;let r=e.pierresTombales.get(t.id);if(r!==void 0&&r>=t.version)return e;let i=new Map(e.tickets);return i.set(t.id,t),{...e,tickets:i}}function cn(e,t,n){let r=new Map(e.tickets);r.delete(t);let i=new Map(e.pierresTombales);return i.set(t,Math.max(n,i.get(t)??0)),{...e,tickets:r,pierresTombales:i}}function ln(e,t,n){let r=new Map(e);return n===null?r.delete(t):r.set(t,n),r}function un(e,t){switch(t.collection){case`ticket`:{if(t.action===`supprime`)return t.id?cn(e,t.id,1/0):e;let n=t.objet;return n?t.action===`archive`?cn(e,n.id,n.version):sn(e,n):e}case`membre`:case`groupe`:case`projet`:{let n=t.id??t.objet?.id;if(!n)return e;let r=t.action===`supprime`?null:t.objet;return t.collection===`membre`?{...e,membres:ln(e.membres,n,r)}:t.collection===`groupe`?{...e,groupes:ln(e.groupes,n,r)}:{...e,projets:ln(e.projets,n,r)}}case`reglages`:return t.objet?{...e,reglages:t.objet}:e;default:return e}}function dn(e,t){return t.reduce(un,e)}function fn(e,t){return{...e,moi:t}}function pn(e,t){return e.ordre===t.ordre?e.cree_le===t.cree_le?e.id<t.id?-1:+(e.id>t.id):e.cree_le<t.cree_le?-1:1:e.ordre-t.ordre}function J(e){return[...e].sort(pn)}function mn(){return{type:`globale`,projets:null,membres:null,groupe:null,regroupement:`aucun`,recherche:``}}function hn(e){return{type:`projet`,projets:e?[e]:null,membres:null,groupe:null,regroupement:`personne`,recherche:``}}function gn(e){return{type:`personne`,projets:null,membres:[e],groupe:null,regroupement:`personne`,recherche:``}}function _n(e){return{type:`personne`,projets:null,membres:null,groupe:e,regroupement:`personne`,recherche:``}}function vn(e,t){return e.type===`personne`&&e.groupe===null&&t.membreId!==null&&e.membres?.length===1&&e.membres[0]===t.membreId}function yn(e){return e.groupes.get(`enfants`)??[...e.groupes.values()].find(e=>e.regle_auto===`enfant`)??null}function bn(e,t){return e.profil===`ecran`?{vue:_n(yn(t)?.id??null),bandeau:null}:(e.profil===`parent`||e.profil===`enfant`)&&e.membre_id?{vue:gn(e.membre_id),bandeau:null}:e.profil===`parent`?{vue:mn(),bandeau:`sans_membre`}:{vue:mn(),bandeau:`lecture`}}function xn(e,t){let{archiver_fait:n,archiver_fait_apres_jours:r}=e.reglages;return[...e.tickets.values()].filter(e=>!Ft(e,t,n,r))}function Sn(e){return e.normalize(`NFD`).replace(/[̀-ͯ]/g,``).toLowerCase().trim()}function Cn(e,t,n){return!!(e.assignes.some(e=>t.has(e))||e.assignes.length===0&&(e.groupe&&n.groupes.get(e.groupe)?.membres.some(e=>t.has(e))||e.statut===`idee`&&e.cree_par&&t.has(e.cree_par)))}function wn(e,t){return e.groupe?[...t.groupes.get(e.groupe)?.membres??[]]:e.membres}function Tn(e,t,n){let r=xn(e,n);if(t.projets){let e=new Set(t.projets);r=r.filter(t=>e.has(t.projet))}let i=wn(t,e);if(i){let n=new Set(i);r=r.filter(r=>Cn(r,n,e)||t.groupe!==null&&r.groupe===t.groupe)}let a=t.type===`globale`?Sn(t.recherche):``;return a&&(r=r.filter(e=>Sn([e.titre,...e.etiquettes].join(` `)).includes(a))),r}function En(e){let t=Object.fromEntries(B.map(e=>[e,[]]));for(let n of J(e))t[n.statut].push(n);return t}function Dn(e,t){let n=[],r=/* @__PURE__ */ new Set;for(let i of t.projets.values()){let t=e.filter(e=>e.projet===i.id);t.forEach(e=>r.add(e.id)),t.length!==0&&n.push({cle:`projet:${i.id}`,type:`projet`,titre:i.nom,projet:i,archive:i.archive,tickets:J(t)})}let i=e.filter(e=>!r.has(e.id));return i.length&&n.push({cle:`projet:?`,type:`sans`,titre:A.carte.projetInconnu,tickets:J(i)}),n}function On(e,t){return e.filter(e=>e.assignes.includes(t)||e.statut===`idee`&&e.assignes.length===0&&e.cree_par===t)}function kn(e,t,n){let r=n.membres?new Set(n.membres):null,i=[],a=/* @__PURE__ */ new Set;for(let o of t.membres.values()){if(r&&!r.has(o.id))continue;let t=On(e,o.id);t.forEach(e=>a.add(e.id)),(t.length!==0||n.garderVides&&!o.archive)&&i.push({cle:`membre:${o.id}`,type:`membre`,titre:o.archive?A.archives.mention(o.prenom):o.prenom,membre:o,tickets:J(t)})}if(!n.complets)return i;let o=/* @__PURE__ */ new Map;for(let t of e)a.has(t.id)||t.assignes.length>0||!t.groupe||t.statut===`idee`||(o.set(t.groupe,[...o.get(t.groupe)??[],t]),a.add(t.id));let s=[...[...t.groupes.keys()].filter(e=>o.has(e)),...[...o.keys()].filter(e=>!t.groupes.has(e))];for(let e of s){let n=t.groupes.get(e),r=n?.nom??e;i.push({cle:`groupe:${e}`,type:`groupe`,titre:A.personne.aPrendreCouloir(r),groupe:n,tickets:J(o.get(e)??[])})}let c=e.filter(e=>!a.has(e.id));return c.length&&i.push({cle:`sans`,type:`sans`,titre:A.personne.sansResponsable,tickets:J(c)}),i}function An(e,t){return J(e.filter(e=>e.groupe===t&&e.assignes.length===0&&e.statut!==`idee`&&e.statut!==`fait`))}function jn(e,t,n){let r=new Set(wn(t,e)??[...e.membres.keys()]),i=[];for(let a of zn(e)){if(!(t.groupe===a.id||a.membres.some(e=>r.has(e))))continue;let e=An(n,a.id);e.length&&i.push({groupe:a,tickets:e})}return i}function Mn(e,t){let n=e.membres.get(t);if(!n||n.role!==`enfant`||!e.reglages.limite_en_cours_active)return null;let r=st(e,t),i=e.reglages.limite_en_cours;return{n:r,limite:i,atteint:r>=i}}function Nn(e,t){let n=e.filter(e=>e.assignes.includes(t)),r=e=>n.filter(t=>t.statut===e).length;return A.personne.resume(r(`en_cours`),r(`a_faire`),r(`en_attente`))}function Pn(e,t){let n=0;for(let r of e.tickets.values())(r.statut===`a_faire`||r.statut===`en_cours`)&&r.assignes.includes(t)&&(n+=1);return n}function Fn(e){let t=e.filter(e=>e.statut!==`idee`);return{total:t.length,idees:e.length-t.length,faits:t.filter(e=>e.statut===`fait`).length}}function In(e,t){return e.filter(e=>e.projet===t&&(e.statut===`a_faire`||e.statut===`en_cours`||e.statut===`en_attente`)).length}function Ln(e,t){return A.compteur(e,t.archiver_fait?A.faitsRecents(t.archiver_fait_apres_jours):A.faitsTous)}function Y(e){return[...e.projets.values()].filter(e=>!e.archive)}function Rn(e){return[...e.membres.values()].filter(e=>!e.archive)}function zn(e){return[...e.groupes.values()].filter(e=>!e.archive)}function Bn(e){return zn(e).filter(e=>e.id!==`tout_le_monde`&&e.regle_auto!==`tous`)}function Vn(e,t,n){let r=new Set(e??n);r.has(t)?r.delete(t):r.add(t);let i=n.filter(e=>r.has(e));return i.length===0||i.length===n.length?null:i}L(`kf-barre-filtres`,class extends R{static properties={ctx:{attribute:!1},vue:{attribute:!1},compteur:{type:String}};constructor(){super(),this.compteur=``}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=Y(e),n=t.map(e=>e.id),r=new Set(this.vue.projets??n),i=Rn(e),a=i.map(e=>e.id),o=this.vue.groupe===null?this.vue.membres:null,s=[[`aucun`,A.filtres.aucun],[`projet`,A.filtres.projet],[`personne`,A.filtres.personne]];return w`<div class="filtres" role="group" aria-label=${A.filtres.groupe}>
      <span class="etiquette-filtre">${A.filtres.projets}</span>
      <div class="groupe-puces">
        ${t.map(e=>w`<button
            type="button"
            class="puce"
            aria-pressed=${r.has(e.id)?`true`:`false`}
            @click=${()=>this._changer({projets:Vn(this.vue.projets,e.id,n)})}
          >
            <span class="pastille" style=${z({background:G(e.couleur)})}></span>${e.nom}
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${A.filtres.personnes}</span>
      <div class="groupe-puces">
        <button
          type="button"
          class="puce"
          aria-pressed=${this.vue.groupe===null&&this.vue.membres===null?`true`:`false`}
          @click=${()=>this._changer({groupe:null,membres:null})}
        >
          ${A.filtres.toutLeMonde}
        </button>
        ${Bn(e).map(e=>w`<button
            type="button"
            class="puce"
            aria-pressed=${this.vue.groupe===e.id?`true`:`false`}
            @click=${()=>this._changer({groupe:e.id,membres:null})}
          >
            ${e.nom}
          </button>`)}
        ${i.map(e=>w`<button
            type="button"
            class="puce avatar-seul"
            aria-label=${e.prenom}
            title=${e.prenom}
            aria-pressed=${o?.includes(e.id)?`true`:`false`}
            @click=${()=>this._changer({groupe:null,membres:Vn(o??[],e.id,a)??null})}
          >
            <kf-avatar .membre=${e} .taille=${32}></kf-avatar>
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${A.filtres.regrouper}</span>
      <div class="segment">
        ${s.map(([e,t])=>w`<button
            type="button"
            aria-pressed=${this.vue.regroupement===e?`true`:`false`}
            @click=${()=>this._changer({regroupement:e})}
          >
            ${t}
          </button>`)}
      </div>
      <span class="compteur">${this.compteur}</span>
    </div>`}}),L(`kf-confirmation`,class extends R{static properties={titreTicket:{type:String}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.titreTicket=``}firstUpdated(){Gt(this.querySelector(`dialog`)),this.querySelector(`button.annuler`)?.focus()}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){return w`<dialog
      role="alertdialog"
      aria-labelledby="kf-titre-confirmation"
      @cancel=${this._annuler}
      @click=${e=>Kt(e)&&this._annuler()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-confirmation">${A.confirmation.titre}</h2>
        <p>${this.titreTicket}</p>
        <p>${A.confirmation.texte}</p>
        <div class="boutons">
          <button type="button" class="bouton annuler" @click=${this._annuler}>
            ${A.actions.annuler}
          </button>
          <button type="button" class="bouton primaire confirmer" @click=${()=>this.surConfirmer()}>
            ${A.actions.ecarter}
          </button>
        </div>
      </div>
    </dialog>`}}),L(`kf-dialogue-attente`,class extends R{static properties={ticket:{attribute:!1},aujourdhui:{type:String},_motif:{state:!0},_relance:{state:!0}};surValider=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.aujourdhui=``,this._motif=``,this._relance=``}firstUpdated(){Gt(this.querySelector(`dialog`)),this.querySelector(`input[name=motif]`)?.focus()}_valider(e){e.preventDefault();let t=this._motif.trim();!t||t.length>200||this.surValider({motif:t,relance_le:this._relance||null})}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){let e=this._motif.trim().length===0;return w`<dialog
      aria-labelledby="kf-titre-attente"
      @cancel=${this._annuler}
      @click=${e=>Kt(e)&&this._annuler()}
    >
      <form class="dialogue" method="dialog" @submit=${this._valider}>
        <h2 id="kf-titre-attente">${A.attente.titre(this.ticket.titre)}</h2>
        <label>
          ${A.attente.motif}
          <input
            name="motif"
            type="text"
            required
            maxlength=${200}
            placeholder=${A.attente.exemple}
            .value=${this._motif}
            @input=${e=>this._motif=e.target.value}
          />
        </label>
        <label>
          ${A.attente.relance}
          <input
            name="relance"
            type="date"
            min=${this.aujourdhui}
            .value=${this._relance}
            @input=${e=>this._relance=e.target.value}
          />
        </label>
        <div class="boutons">
          <button type="button" class="bouton" @click=${this._annuler}>${A.actions.annuler}</button>
          <button type="submit" class="bouton primaire" ?disabled=${e}>${A.attente.valider}</button>
        </div>
      </form>
    </dialog>`}});var X=Ue(class extends We{constructor(e){if(super(e),e.type!==N.PROPERTY&&e.type!==N.ATTRIBUTE&&e.type!==N.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!qe(e))throw Error("`live` bindings can only contain a single expression")}render(e){return e}update(e,[t]){if(t===T||t===E)return t;let n=e.element,r=e.name;if(e.type===N.PROPERTY){if(t===n[r])return T}else if(e.type===N.BOOLEAN_ATTRIBUTE){if(!!t===n.hasAttribute(r))return T}else if(e.type===N.ATTRIBUTE&&n.getAttribute(r)===t+``)return T;return Xe(e),t}});function Hn(e){switch(e){case`deconnecte`:return A.etat.deconnecte;case`indisponible`:return A.etat.indisponible;case`session_expiree`:return A.etat.sessionExpiree;default:return``}}var Un=w`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"></path>
</svg>`,Wn=w`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`,Gn=w`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z" stroke="currentColor" stroke-width="1.8" fill="none"></path>
  <path d="M19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7.6 7.6 0 0 1-2 1.2L14.8 21h-3.6l-.3-2.4a7.6 7.6 0 0 1-2-1.2l-1.9.7-2-3.4 1.6-1.2a7.7 7.7 0 0 1 0-2.4L3 9.9l2-3.4 1.9.7a7.6 7.6 0 0 1 2-1.2L9.2 3h3.6l.3 2.4a7.6 7.6 0 0 1 2 1.2l1.9-.7 2 3.4-1.6 1.2a7.7 7.7 0 0 1 0 2.4z" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"></path>
</svg>`;L(`kf-entete`,class extends R{static properties={ctx:{attribute:!1},vue:{attribute:!1},epinglees:{attribute:!1},courante:{attribute:!1},etatClient:{type:String},etroit:{type:Boolean},menuVues:{type:Boolean},enfant:{attribute:!1},ecran:{type:Boolean},creation:{type:String},parametres:{type:Boolean}};surCreer=()=>void 0;surParametres=()=>void 0;surOnglet=()=>void 0;surRecherche=()=>void 0;surMenuVues=()=>void 0;surPasMoi=()=>void 0;constructor(){super(),this.ctx=null,this.vue=null,this.epinglees=[],this.courante=null,this.etatClient=`arrete`,this.etroit=!1,this.menuVues=!1,this.enfant=null,this.ecran=!1,this.creation=``,this.parametres=!1}_boutonsP1d(){let e=this.ctx?.actif??!1;return w`${this.creation?w`<button
          type="button"
          class="bouton primaire creer"
          ?disabled=${!e}
          aria-label=${this.creation===`complet`?A.creation.nouveauTicket:A.creation.jaiUneIdee}
          @click=${()=>this.surCreer()}
        >
          + ${this.etroit?E:this.creation===`complet`?A.creation.nouveauTicket:A.creation.jaiUneIdee}
        </button>`:E}
    ${this.parametres?w`<button
          type="button"
          class="bouton-icone roue"
          aria-label=${A.parametres.entree}
          title=${A.parametres.entree}
          @click=${()=>this.surParametres()}
        >
          ${Gn}
        </button>`:E}`}_menuHA(){this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}_indicateur(){return w`<span class="puce-etat" role="status" aria-live="polite">${Hn(this.etatClient)}</span>`}_choixCourant(){return this.vue?this.courante?`enr:${this.courante}`:this.ctx&&vn(this.vue,this.ctx.acteur)?`mes-taches`:this.vue.type:``}_qui(){return this.enfant?w`<span class="qui"
        ><kf-avatar .membre=${this.enfant} .taille=${36}></kf-avatar>${A.ecran.tuEs(this.enfant.prenom)}</span
      >
      <button type="button" class="bouton" @click=${()=>this.surPasMoi()}>${A.ecran.pasMoi}</button>`:E}_etroit(){let e=this._choixCourant(),t=this.ctx?.acteur,n=t?.membreId?this.ctx?.etat.membres.get(t.membreId):void 0,r=[...t?.membreId?[[`mes-taches`,A.vues.mesTaches]]:[],[`globale`,A.vues.globale],[`projet`,A.vues.projet],[`personne`,A.vues.personne],...this.epinglees.map(e=>[`enr:${e.id}`,e.nom])];return w`<header class="entete">
      <button type="button" class="bouton-icone" aria-label=${A.mobile.menu} @click=${this._menuHA}>
        ${Un}
      </button>
      <h1>${A.titre}</h1>
      ${this._indicateur()}
      ${n&&!this.enfant?w`<kf-avatar .membre=${n} .taille=${36}></kf-avatar>`:E}
      ${this.vue&&(!this.ecran||this.enfant)?w`<select
            class="liste-vues"
            aria-label=${A.vues.choisir}
            .value=${X(e)}
            @change=${e=>this.surOnglet(e.target.value)}
          >
            ${r.map(([t,n])=>w`<option value=${t} ?selected=${t===e}>${n}</option>`)}
          </select>`:E}
      ${this.menuVues?w`<button type="button" class="bouton petit" @click=${()=>this.surMenuVues()}>
            ${A.vues.menu}
          </button>`:E}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}render(){if(this.etroit)return this._etroit();let e=this.vue,t=[[`globale`,A.vues.globale],[`projet`,A.vues.projet],[`personne`,A.vues.personne]],n=e&&!(this.ecran&&!this.enfant);return w`<header class="entete">
      <h1>${A.titre}</h1>
      ${n?w`<nav class="onglets-vues" aria-label=${A.vues.menu}>
            ${t.map(([t,n])=>w`<button
                type="button"
                aria-current=${!this.courante&&e?.type===t?`page`:`false`}
                @click=${()=>this.surOnglet(t)}
              >
                ${n}
              </button>`)}
            ${this.epinglees.map(e=>w`<button
                type="button"
                data-vue=${e.id}
                aria-current=${this.courante===e.id?`page`:`false`}
                @click=${()=>this.surOnglet(`enr:${e.id}`)}
              >
                ${e.nom}
              </button>`)}
          </nav>`:E}
      ${this._indicateur()}
      <span class="espace"></span>
      ${e?.type===`globale`?w`<label class="recherche">
            ${Wn}
            <input
              type="search"
              placeholder=${A.filtres.rechercher}
              aria-label=${A.filtres.rechercher}
              .value=${e.recherche}
              @input=${e=>this.surRecherche(e.target.value)}
            />
          </label>`:E}
      ${this.menuVues?w`<button type="button" class="bouton" aria-haspopup="dialog" @click=${()=>this.surMenuVues()}>
            ${A.vues.menu}
          </button>`:E}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}});var Kn=1e4;function qn(e,t){return e.projets.get(t)?.nature_par_defaut??`coup_de_main`}function Jn(e,t){return t&&e.projets.get(t)&&!e.projets.get(t)?.archive?t:[...e.projets.values()].find(e=>!e.archive)?.id??``}function Yn(e,t,n){return{titre:``,description:``,projet:n,statut:t,assignes:[],groupe:null,priorite:`normale`,echeanceDate:``,echeanceHeure:``,etiquettes:[],motif:``,relance:``,picto:null,nature:qn(e,n),natureTouchee:!1}}function Xn(e,t){let n=e.statut===`idee`;return{titre:e.titre,description:e.description,projet:e.projet,statut:e.statut,assignes:[...e.assignes],groupe:e.groupe,priorite:e.priorite,echeanceDate:e.echeance?.date??``,echeanceHeure:e.echeance?.heure??``,etiquettes:[...e.etiquettes],motif:e.attente?.motif??``,relance:e.attente?.relance_le??``,picto:e.picto,nature:n?qn(t,e.projet):e.nature,natureTouchee:!n}}function Zn(e,t){return e.natureTouchee?e.nature:qn(t,e.projet)}function Qn(e,t,n){return{...e,projet:t,nature:e.natureTouchee?e.nature:qn(n,t)}}function $n(e,t){return{...e,nature:t,natureTouchee:!0}}function er(e){return e.echeanceDate?{date:e.echeanceDate,heure:e.echeanceHeure||null}:null}function tr(e){return{motif:e.motif.trim(),relance_le:e.relance||null}}var nr=(e,t)=>JSON.stringify(e)===JSON.stringify(t);function rr(e,t,n={}){let r={},i=t.titre.trim();return i!==e.titre&&(r.titre=i),t.description!==e.description&&(r.description=t.description),t.projet!==e.projet&&(r.projet=t.projet),t.statut!==e.statut&&(r.statut=t.statut),nr(t.assignes,e.assignes)||(r.assignes=t.assignes),t.groupe!==e.groupe&&(r.groupe=t.groupe),t.priorite!==e.priorite&&(r.priorite=t.priorite),nr(er(t),e.echeance)||(r.echeance=er(t)),nr(t.etiquettes,e.etiquettes)||(r.etiquettes=t.etiquettes),t.statut===`en_attente`&&!nr(tr(t),e.attente)&&(r.attente=tr(t)),t.picto!==e.picto&&(r.picto=t.picto),!n.sansNature&&t.natureTouchee&&(t.nature!==e.nature||e.statut===`idee`&&t.statut!==`idee`)&&(r.nature=t.nature),r}function ir(e,t){return Object.keys(e).some(n=>JSON.stringify(e[n])!==JSON.stringify(t[n]))}function ar(e){let t={titre:e.titre.trim(),projet:e.projet,statut:e.statut};return e.description&&(t.description=e.description),e.assignes.length&&(t.assignes=e.assignes),e.groupe&&(t.groupe=e.groupe),e.priorite!==`normale`&&(t.priorite=e.priorite),e.echeanceDate&&(t.echeance=er(e)),e.etiquettes.length&&(t.etiquettes=e.etiquettes),e.statut===`en_attente`&&(t.attente=tr(e)),e.picto&&(t.picto=e.picto),e.natureTouchee&&(t.nature=e.nature),t}function or(e,t=null){let n=A.fiche.erreurs,r={},i=e.titre.trim();return i?i.length>200&&(r.titre=n.tropLong(200)):r.titre=n.titreVide,e.statut===`en_attente`&&(e.motif.trim()?e.motif.trim().length>200&&(r.motif=n.tropLong(200)):r.motif=n.motifVide),e.echeanceHeure&&!e.echeanceDate&&(r.heure=n.heureSansDate),e.picto!==null&&e.picto!==t&&!Bt(e.picto)&&(r.picto=n.picto),e.etiquettes.length>20?r.etiquettes=n.tropEtiquettes(20):e.etiquettes.some(e=>e.length>50)&&(r.etiquettes=n.etiquetteLongue(50)),e.description.length>1e4&&(r.description=n.tropLong(Kn)),e.projet||(r.projet=n.projetVide),r}function sr(e){let t=or(e),n={};for(let e of[`titre`,`projet`,`picto`])t[e]&&(n[e]=t[e]);return n}var cr={titre:`titre`,description:`description`,projet:`projet`,statut:`colonne`,assignes:`assignes`,groupe:`assignes`,priorite:`priorite`,echeance:`echeance`,"echeance.date":`echeance`,"echeance.heure":`heure`,etiquettes:`etiquettes`,attente:`motif`,"attente.motif":`motif`,"attente.relance_le":`relance`,picto:`picto`,nature:`nature`},lr=/* @__PURE__ */ new Set([`unauthorized`,`conflict`,`limite_en_cours`,`not_found`]);function ur(e){let t=j(e);if(t===3)return{champs:{},global:{titre:A.erreurs.connexionPerdue,texte:A.fiche.connexionPerdue}};let n=ze(e)??A.erreurs.inattendue,r={},i=!1;if(!lr.has(String(t)))for(let t of Re(e)){let e=cr[t.replace(/\[\d+\]/g,``)];e?r[e]??=n:i=!0}return{champs:r,global:!Object.keys(r).length||i?Be(e,!1):null}}var dr=[`titre`,`colonne`,`motif`,`relance`,`assignes`,`projet`,`echeance`,`heure`,`priorite`,`nature`,`picto`,`description`,`etiquettes`];function fr(e){let t=/* @__PURE__ */ new Set;for(let n of e.tickets.values())for(let e of n.etiquettes)t.add(e);return[...t].sort((e,t)=>e.localeCompare(t,`fr`))}function pr(e,t){let n=[...e];for(let e of t.split(`,`)){let t=e.trim();t&&!n.includes(t)&&n.push(t)}return n}var mr=0;L(`kf-confirmation-inline`,class extends R{static properties={texte:{type:String},libelle:{type:String},danger:{type:Boolean},occupe:{type:Boolean}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;_id=`kf-confirmation-${++mr}`;constructor(){super(),this.texte=``,this.libelle=``,this.danger=!1,this.occupe=!1}firstUpdated(){this.querySelector(`button.annuler`)?.focus()}_touche=e=>{e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),this.surAnnuler())};render(){return w`<div
      class="confirmation-inline"
      role="alertdialog"
      aria-labelledby=${this._id}
      @keydown=${this._touche}
    >
      <p id=${this._id}>${this.texte}</p>
      <div class="boutons">
        <button type="button" class="bouton annuler" @click=${()=>this.surAnnuler()}>
          ${A.actions.annuler}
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
    </div>`}});var hr=[{emoji:`🧸`,libelle:`Jouets`},{emoji:`🪥`,libelle:`Dents`},{emoji:`🛏️`,libelle:`Lit`},{emoji:`🍽️`,libelle:`Table`},{emoji:`🧺`,libelle:`Linge`},{emoji:`🐱`,libelle:`Animal`},{emoji:`🐶`,libelle:`Chien`},{emoji:`📚`,libelle:`Devoirs`},{emoji:`🎒`,libelle:`Cartable`},{emoji:`🎹`,libelle:`Instrument`},{emoji:`🛒`,libelle:`Courses`},{emoji:`🧹`,libelle:`Ménage`},{emoji:`🧽`,libelle:`Vaisselle`},{emoji:`🗑️`,libelle:`Poubelles`},{emoji:`🚿`,libelle:`Douche`},{emoji:`🛁`,libelle:`Bain`},{emoji:`👕`,libelle:`Habits`},{emoji:`🌱`,libelle:`Plantes`},{emoji:`🍳`,libelle:`Cuisine`},{emoji:`🚗`,libelle:`Voiture`},{emoji:`⚽`,libelle:`Sport`},{emoji:`🎨`,libelle:`Dessin`},{emoji:`🔧`,libelle:`Bricolage`},{emoji:`📞`,libelle:`Appel`},{emoji:`🎁`,libelle:`Cadeau`},{emoji:`🏖️`,libelle:`Vacances`},{emoji:`💊`,libelle:`Médicament`},{emoji:`🦷`,libelle:`Dentiste`}],gr=[[`broom`,`balai ménage nettoyer`],[`vacuum`,`aspirateur ménage`],[`spray-bottle`,`produit ménage nettoyer vitres`],[`washing-machine`,`machine à laver lessive linge`],[`tumble-dryer`,`sèche-linge linge`],[`hanger`,`cintre habits ranger`],[`tshirt-crew`,`tee-shirt habits vêtements`],[`shoe-sneaker`,`chaussures baskets`],[`iron`,`repassage fer linge`],[`dishwasher`,`lave-vaisselle vaisselle`],[`silverware-fork-knife`,`couverts table repas`],[`silverware-clean`,`vaisselle propre`],[`pot-steam`,`cuisine casserole repas`],[`chef-hat`,`cuisine cuisiner`],[`food-apple`,`pomme fruit goûter`],[`food`,`repas manger`],[`bread-slice`,`pain boulangerie petit-déjeuner`],[`cup`,`tasse boire`],[`coffee`,`café`],[`fridge`,`frigo réfrigérateur courses`],[`cart`,`courses chariot magasin`],[`basket`,`panier courses`],[`shopping`,`achats sac courses`],[`store`,`magasin commerce`],[`trash-can`,`poubelle déchets`],[`recycle`,`recyclage tri poubelle jaune`],[`delete-empty`,`vider poubelle`],[`bed`,`lit chambre dormir`],[`bed-king`,`grand lit chambre`],[`sleep`,`dormir sieste`],[`toothbrush`,`brosse à dents dents`],[`toothbrush-electric`,`brosse électrique dents`],[`tooth`,`dent dentiste`],[`shower`,`douche se laver`],[`bathtub`,`bain baignoire`],[`hand-wash`,`lavage des mains`],[`toilet`,`toilettes wc pot`],[`hair-dryer`,`sèche-cheveux coiffure`],[`content-cut`,`ciseaux coiffeur couper`],[`pill`,`médicament pilule santé`],[`medical-bag`,`trousse santé médecin`],[`hospital-box`,`médecin santé`],[`stethoscope`,`médecin docteur`],[`bandage`,`pansement bobo`],[`thermometer`,`thermomètre fièvre`],[`book-open-variant`,`livre lecture lire`],[`book-education`,`manuel école devoirs`],[`bookshelf`,`bibliothèque livres`],[`library`,`médiathèque bibliothèque`],[`school`,`école classe`],[`bag-personal`,`cartable sac à dos`],[`pencil`,`crayon écrire`],[`lead-pencil`,`crayon dessin`],[`notebook`,`cahier devoirs`],[`calculator`,`calcul maths`],[`abacus`,`boulier compter`],[`alphabetical`,`alphabet lettres lecture`],[`translate`,`langue anglais traduction`],[`flask`,`sciences expérience`],[`earth`,`terre géographie planète`],[`palette`,`peinture dessin couleurs`],[`brush`,`pinceau peinture`],[`draw`,`dessin dessiner`],[`scissors-cutting`,`découpage bricolage ciseaux`],[`piano`,`piano instrument musique`],[`guitar-acoustic`,`guitare instrument musique`],[`violin`,`violon instrument musique`],[`music`,`musique chanson`],[`microphone`,`chant micro`],[`headphones`,`casque écouter`],[`soccer`,`football foot ballon sport`],[`basketball`,`basket ballon sport`],[`tennis`,`tennis raquette sport`],[`swim`,`natation piscine nager`],[`bike`,`vélo bicyclette`],[`run`,`course courir sport`],[`dance-ballroom`,`danse`],[`karate`,`judo karaté sport`],[`horse`,`cheval équitation poney`],[`skateboard`,`skate planche`],[`gamepad-variant`,`jeux vidéo console manette`],[`puzzle`,`puzzle jeu`],[`cards-playing`,`cartes jeu de société`],[`dice-5`,`dé jeu de société`],[`chess-knight`,`échecs jeu`],[`toy-brick`,`lego briques jouets`],[`teddy-bear`,`nounours peluche jouets doudou`],[`kite`,`cerf-volant jouer`],[`television`,`télé film dessin animé`],[`movie`,`film cinéma`],[`popcorn`,`popcorn cinéma`],[`cat`,`chat animal`],[`dog`,`chien animal promener`],[`dog-side`,`chien promenade`],[`fish`,`poisson aquarium`],[`rabbit`,`lapin animal`],[`bird`,`oiseau animal`],[`paw`,`patte animal nourrir`],[`bone`,`os chien`],[`sprout`,`pousse plante jardin`],[`flower`,`fleur jardin`],[`watering-can`,`arrosoir arroser plantes`],[`tree`,`arbre jardin`],[`leaf`,`feuille ramasser jardin`],[`grass`,`herbe gazon pelouse`],[`mower`,`tondeuse tondre pelouse`],[`shovel`,`pelle jardin`],[`hammer`,`marteau bricolage`],[`hammer-wrench`,`outils bricolage réparer`],[`wrench`,`clé réparer bricolage`],[`screwdriver`,`tournevis bricolage`],[`saw-blade`,`scie bricolage`],[`format-paint`,`peindre peinture murs`],[`lightbulb`,`ampoule lumière`],[`power-plug`,`prise électricité`],[`water`,`eau`],[`water-pump`,`plomberie fuite`],[`pipe-wrench`,`plombier plomberie`],[`home`,`maison`],[`home-variant`,`maison logis`],[`sofa`,`canapé salon`],[`door`,`porte`],[`window-closed`,`fenêtre vitres`],[`garage`,`garage`],[`key`,`clé clés`],[`car`,`voiture`],[`car-wash`,`laver la voiture`],[`gas-station`,`essence plein carburant`],[`bus`,`bus transport`],[`train`,`train voyage`],[`airplane`,`avion voyage vacances`],[`bag-suitcase`,`valise bagages voyage`],[`beach`,`plage vacances mer`],[`tent`,`camping tente`],[`map`,`carte voyage`],[`passport`,`passeport papiers`],[`calendar`,`calendrier date`],[`calendar-check`,`rendez-vous agenda`],[`clock-outline`,`heure horloge`],[`alarm`,`réveil alarme`],[`bell`,`cloche rappel`],[`phone`,`téléphone appeler appel`],[`email`,`courriel mail lettre`],[`mailbox`,`boîte aux lettres courrier`],[`file-document`,`papiers document administratif`],[`cash`,`argent payer`],[`piggy-bank`,`tirelire économies`],[`credit-card`,`carte bancaire payer`],[`gift`,`cadeau anniversaire`],[`cake-variant`,`gâteau anniversaire`],[`party-popper`,`fête`],[`balloon`,`ballon fête`],[`heart`,`cœur amour`],[`star`,`étoile`],[`emoticon-happy`,`content sourire`],[`hand-heart`,`aider coup de main`],[`account-group`,`famille groupe`],[`baby-face`,`bébé`],[`baby-carriage`,`poussette bébé`],[`human-male-child`,`enfant`],[`weight-lifter`,`sport musculation`],[`meditation`,`calme yoga`],[`church`,`église`],[`hospital-building`,`hôpital`],[`laptop`,`ordinateur`],[`cellphone`,`portable smartphone`],[`printer`,`imprimante imprimer`],[`camera`,`photo appareil`],[`umbrella`,`parapluie pluie`],[`weather-sunny`,`soleil beau temps`],[`snowflake`,`neige hiver`],[`pine-tree`,`sapin noël`],[`candle`,`bougie`]].map(([e,t])=>({nom:`mdi:${e}`,mots:t}));function _r(e){return e.normalize(`NFD`).replace(/\p{M}/gu,``).toLowerCase().trim()}function vr(e,t=48){let n=_r(e).split(/\s+/).filter(Boolean);return gr.filter(e=>{let t=_r(`${e.nom} ${e.mots}`);return n.every(e=>t.includes(e))}).slice(0,t)}L(`kf-recherche-icone`,class extends R{static properties={valeur:{type:String},_recherche:{state:!0}};surChoisir=()=>void 0;constructor(){super(),this.valeur=``,this._recherche=``}_picker(){return customElements.get(`ha-icon-picker`)?w`<div class="picker-ha">
      <ha-icon-picker
        .value=${this.valeur.startsWith(`mdi:`)?this.valeur:``}
        .label=${A.icones.picker}
        @value-changed=${e=>{let t=e.detail?.value??``;Ht(t)&&this.surChoisir(t)}}
      ></ha-icon-picker>
    </div>`:E}render(){let e=this._recherche.trim(),t=vr(e),n=Ht(e)&&!t.some(t=>t.nom===e);return w`<div class="recherche-icone">
      ${this._picker()}
      <input
        type="search"
        class="champ"
        aria-label=${A.icones.titre}
        placeholder=${A.icones.recherche}
        .value=${this._recherche}
        @input=${e=>this._recherche=e.target.value}
      />
      <div class="grille-icones" role="listbox" aria-label=${A.icones.titre}>
        ${n?w`<button
              type="button"
              role="option"
              class="icone-choix manuel"
              aria-selected="false"
              @click=${()=>this.surChoisir(e)}
            >
              ${A.icones.utiliser(e)}
            </button>`:E}
        ${t.map(e=>w`<button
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
        ${!t.length&&!n?w`<span class="mention">${A.icones.aucune}</span>`:E}
      </div>
    </div>`}});var yr=w`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M20 20l-4.8-4.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"></path>
</svg>`,br=0;L(`kf-selecteur-picto`,class extends R{static properties={valeur:{attribute:!1},origine:{attribute:!1},desactive:{type:Boolean},ouvert:{type:Boolean},erreur:{type:String}};surChoisir=()=>void 0;_id=`kf-picto-${++br}`;constructor(){super(),this.valeur=null,this.origine=null,this.desactive=!1,this.ouvert=!1,this.erreur=``}_choisir(e){this.surChoisir(e)}render(){let e=this.valeur,t=e?.startsWith(`mdi:`)?e:null,n=e=>!!e&&!e.startsWith(`mdi:`)&&!hr.some(t=>t.emoji===e),r=n(e)?e:n(this.origine)?this.origine:null;return w`<div class="selecteur-picto">
      <span id=${this._id} class="etiquette-champ"
        >${A.fiche.picto} <span class="aide">· ${A.fiche.pictoAide}</span></span
      >
      <div
        class="grille-pictos"
        role="radiogroup"
        aria-labelledby=${this._id}
        aria-invalid=${this.erreur?`true`:`false`}
        aria-describedby=${this.erreur?`${this._id}-erreur`:E}
      >
        ${hr.map(t=>w`<button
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
        ${r?w`<button
              type="button"
              role="radio"
              class="picto-choix actuel"
              aria-checked=${e===r?`true`:`false`}
              aria-label=${A.fiche.pictoActuel(r)}
              title=${A.fiche.pictoActuel(r)}
              ?disabled=${this.desactive}
              @click=${()=>this._choisir(r)}
            >
              ${r}
            </button>`:E}
        ${t?w`<button
              type="button"
              role="radio"
              class="picto-choix mdi"
              aria-checked="true"
              aria-label=${t}
              title=${t}
              ?disabled=${this.desactive}
            >
              <kf-icone .icone=${t} .repli=${t.slice(4)}></kf-icone>
            </button>`:E}
        <button
          type="button"
          class="bouton petit chercher"
          aria-expanded=${this.ouvert?`true`:`false`}
          ?disabled=${this.desactive}
          @click=${()=>this.ouvert=!this.ouvert}
        >
          ${yr}${A.fiche.chercherIcone}
        </button>
        <button
          type="button"
          role="radio"
          class="bouton petit aucun"
          aria-checked=${e===null?`true`:`false`}
          ?disabled=${this.desactive}
          @click=${()=>this._choisir(null)}
        >
          ${A.fiche.aucun}
        </button>
      </div>
      ${this.erreur?w`<span class="erreur-champ" id="${this._id}-erreur">${this.erreur}</span>`:E}
      ${this.ouvert?w`<kf-recherche-icone
            .valeur=${t??``}
            .surChoisir=${e=>{this.ouvert=!1,this._choisir(e)}}
          ></kf-recherche-icone>`:E}
    </div>`}});var xr=3e3,Sr=[`obligatoire`,`coup_de_main`],Cr=[`basse`,`normale`,`haute`],wr=w`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path>
</svg>`,Tr=w`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;L(`kf-fiche`,class extends R{static properties={ctx:{attribute:!1},demande:{attribute:!1},ticket:{attribute:!1},simplifie:{type:Boolean},aujourdhui:{type:String},ouvrirIcones:{type:Boolean},_brouillon:{state:!0},_erreurs:{state:!0},_global:{state:!0},_envoi:{state:!0},_confirmation:{state:!0},_conflit:{state:!0},_onglet:{state:!0},_saisieEtiquette:{state:!0},_texteSauve:{state:!0},_succes:{state:!0},_choixIdee:{state:!0}};api=null;surFermer=()=>void 0;_origine=null;_initial=null;_minuterieSucces=null;constructor(){super(),this.ticket=void 0,this.simplifie=!1,this.aujourdhui=``,this.ouvrirIcones=!1,this._brouillon=null,this._erreurs={},this._global=null,this._envoi=!1,this._confirmation=null,this._conflit=null,this._onglet=`ecrire`,this._saisieEtiquette=``,this._texteSauve=null,this._succes=null,this._choixIdee=`idee`}set confirmationInitiale(e){this._confirmation=e}disconnectedCallback(){super.disconnectedCallback(),this._minuterieSucces!==null&&clearTimeout(this._minuterieSucces),this._minuterieSucces=null}_fermerApresEnvoi(){this.isConnected&&this.surFermer()}willUpdate(){if(!this._brouillon){let e=this.demande;e.mode===`edition`&&this.ticket?(this._origine=this.ticket,this._brouillon=Xn(this.ticket,this.ctx.etat),this._initial=this._brouillon):e.mode===`creation`&&(this._brouillon=Yn(this.ctx.etat,e.statut,e.projet),this._initial=this._brouillon,this._choixIdee=e.statut===`a_faire`&&this.ctx.etat.reglages.enfants_creent_directement?`moi`:`idee`)}let e=this._origine;e&&this.ticket&&!this._envoi&&this.ticket.version>e.version&&this._conflit===null&&(this._conflit=`ailleurs`)}firstUpdated(){Gt(this.querySelector(`dialog`)),this.querySelector(`input[name=titre]`)?.focus()}get _b(){return this._brouillon}_maj(e){this._brouillon={...this._b,...e};let t=Object.keys(e);if(t.length&&Object.keys(this._erreurs).length){let e={...this._erreurs},n={statut:`colonne`,echeanceDate:`echeance`,echeanceHeure:`heure`,relance:`relance`,groupe:`assignes`};for(let r of t)delete e[n[r]??r];this._erreurs=e}}get _disparu(){return this.demande.mode===`edition`&&!this.ticket}_fermer=e=>{e?.preventDefault(),this.surFermer()};get _modifie(){return this._succes||!this._initial||!this._brouillon?!1:ir(this._initial,this._brouillon)||this._saisieEtiquette.trim()!==``}_fermerSiRienAPerdre(){this._modifie?this._confirmation=`abandonner`:this.surFermer()}_surAnnulation=e=>{e.preventDefault(),this._confirmation?this._confirmation=null:this._fermerSiRienAPerdre()};async _focusErreur(){await this.updateComplete;let e=dr.find(e=>this._erreurs[e]);e?this.querySelector(`[data-champ="${e}"]`)?.focus():this.querySelector(`.erreur-globale`)?.focus()}_echec(e){if(j(e)===`version_conflict`){this._conflit=`refus`,this._global=null;return}let{champs:t,global:n}=ur(e);this._erreurs=t,this._global=n,this._focusErreur()}async _executer(e){if(!this.api||this._envoi)return!1;this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){return this._echec(e),!1}finally{this._envoi=!1}}async _enregistrer(e){e?.preventDefault();let t=this.api;if(!t||this._disparu)return;let n=this._b,r=this.simplifie?sr(n):or(n,this._origine?.picto??null);if(this._erreurs=r,Object.keys(r).length){this._focusErreur();return}if(this.simplifie){let e=this.ctx.acteur.membreId,r=this.ctx.etat.reglages.enfants_creent_directement&&this._choixIdee===`moi`,i={titre:n.titre.trim(),projet:n.projet,statut:r?`a_faire`:`idee`};if(r&&e&&(i.assignes=[e]),n.picto&&(i.picto=n.picto),await this._executer(()=>t.creer(i))){if(!this.isConnected)return;this._succes=r?A.fiche.ticketCree:A.fiche.ideePartie,this._minuterieSucces=setTimeout(()=>{this._minuterieSucces=null,this._fermerApresEnvoi()},xr)}return}if(this.demande.mode===`creation`){await this._executer(()=>t.creer(ar(n)))&&this._fermerApresEnvoi();return}let i=this._origine,a=rr(i,n);Object.keys(a).length?await this._executer(()=>t.modifier(i.id,i.version,a))&&this._fermerApresEnvoi():this.surFermer()}async _valider(){let e=this.api,t=this._origine;if(!e||!t||this._disparu)return;let n=this._b,r=or(n,t.picto);this._erreurs=r,Object.keys(r).length?this._focusErreur():await this._executer(async()=>{let r=rr(t,n,{sansNature:!0}),i=t;Object.keys(r).length&&(i=await e.modifier(t.id,t.version,r),this._origine=i,this._conflit===`ailleurs`&&(this._conflit=null)),await e.valider(i,n.natureTouchee?n.nature:void 0)})&&this._fermerApresEnvoi()}async _confirmer(){let e=this.api,t=this._origine,n=this._confirmation;if(!e||!t||!n||n===`abandonner`)return;let r=await this._executer(()=>n===`ecarter`?e.ecarter(t):n===`archiver`?e.archiver(t):e.supprimer(t));this._confirmation=null,r&&this._fermerApresEnvoi()}_recharger(){let e=this.ticket;if(!e)return;let t=this._b.description,n=this._origine?.description??``;this._texteSauve=t!==n&&t!==e.description?t:null,this._origine=e,this._brouillon=Xn(e,this.ctx.etat),this._initial=this._brouillon,this._conflit=null,this._erreurs={},this._global=null}_ajouterEtiquettes(){this._saisieEtiquette.trim()&&(this._maj({etiquettes:pr(this._b.etiquettes,this._saisieEtiquette)}),this._saisieEtiquette=``)}_aria(e){let t=this._erreurs[e];return{invalide:t?`true`:`false`,decrit:t?`kf-fiche-erreur-${e}`:void 0}}_erreur(e){let t=this._erreurs[e];return t?w`<span class="erreur-champ" id="kf-fiche-erreur-${e}">${t}</span>`:E}_pictoGrand(){let e=this._b.picto,t=Vt(e);return!e||!t?E:w`<span class="picto-grand" role="img" aria-label=${A.fiche.pictoChoisi}
      >${t===`emoji`?e:w`<kf-icone .icone=${e} .repli=${e.slice(4)}></kf-icone>`}</span
    >`}_champTitre(){let e=this._aria(`titre`);return w`<div class="champ-fiche">
      <label for="kf-fiche-titre">${A.fiche.titre}</label>
      <div class="ligne-titre">
        ${this._pictoGrand()}
        <input
          id="kf-fiche-titre"
          name="titre"
          data-champ="titre"
          class="champ"
          maxlength=${200}
          required
          placeholder=${A.fiche.titreExemple}
          aria-invalid=${e.invalide}
          aria-describedby=${e.decrit??E}
          .value=${X(this._b.titre)}
          @input=${e=>this._maj({titre:e.target.value})}
        />
      </div>
      ${this._erreur(`titre`)}
    </div>`}_champProjet(e){let{etat:t}=this.ctx,n=this._b,r=[...t.projets.values()].filter(e=>!e.archive||e.id===n.projet),i=this._aria(`projet`);return w`<div class="champ-fiche">
      <label for="kf-fiche-projet">${A.fiche.projet}</label>
      <select
        id="kf-fiche-projet"
        data-champ="projet"
        class="champ"
        ?disabled=${e}
        aria-invalid=${i.invalide}
        aria-describedby=${i.decrit??E}
        .value=${X(n.projet)}
        @change=${e=>{this._brouillon=Qn(this._b,e.target.value,t)}}
      >
        ${r.map(e=>w`<option value=${e.id} ?selected=${e.id===n.projet}>
            ${e.nom}${e.archive?` (${A.fiche.archive})`:``}
          </option>`)}
      </select>
      ${this._erreur(`projet`)}
    </div>`}_radios(e,t,n,r,i,a,o){let s=this._aria(o);return w`<div class="champ-fiche">
      <span id=${e} class="etiquette-champ">${t}</span>
      <div
        class="segment-fiche"
        role="radiogroup"
        aria-labelledby=${e}
        aria-invalid=${s.invalide}
        aria-describedby=${s.decrit??E}
      >
        ${n.map((e,t)=>w`<button
            type="button"
            role="radio"
            data-valeur=${e}
            data-champ=${t===0?o:E}
            aria-checked=${e===r?`true`:`false`}
            ?disabled=${this._envoi}
            @click=${()=>a(e)}
          >
            ${i(e)}
          </button>`)}
      </div>
      ${this._erreur(o)}
    </div>`}_champAttente(){let e=this._b,t=this._aria(`motif`),n=this._aria(`relance`);return w`<div class="rang-fiche">
      <div class="champ-fiche large">
        <label for="kf-fiche-motif">${A.fiche.motif}</label>
        <input
          id="kf-fiche-motif"
          data-champ="motif"
          class="champ"
          maxlength=${200}
          placeholder=${A.fiche.motifExemple}
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??E}
          .value=${X(e.motif)}
          @input=${e=>this._maj({motif:e.target.value})}
        />
        ${this._erreur(`motif`)}
      </div>
      <div class="champ-fiche">
        <label for="kf-fiche-relance">${A.fiche.relance}</label>
        <input
          id="kf-fiche-relance"
          data-champ="relance"
          class="champ"
          type="date"
          min=${this.aujourdhui||E}
          aria-invalid=${n.invalide}
          aria-describedby=${n.decrit??E}
          .value=${X(e.relance)}
          @input=${e=>this._maj({relance:e.target.value})}
        />
        ${this._erreur(`relance`)}
      </div>
    </div>`}_champAssignes(){let{etat:e}=this.ctx,t=this._b,n=this._aria(`assignes`);return w`<div class="champ-fiche">
      <span id="kf-fiche-lbl-qui" class="etiquette-champ">${A.fiche.assignes}</span>
      <div
        class="groupe-puces"
        role="group"
        aria-labelledby="kf-fiche-lbl-qui"
        aria-invalid=${n.invalide}
        aria-describedby=${n.decrit??E}
      >
        ${[...e.membres.values()].filter(e=>!e.archive||t.assignes.includes(e.id)).map((e,n)=>{let r=t.assignes.includes(e.id);return w`<button
            type="button"
            class="puce membre"
            data-membre=${e.id}
            data-champ=${n===0?`assignes`:E}
            aria-pressed=${r?`true`:`false`}
            @click=${()=>this._maj({assignes:this._b.assignes.includes(e.id)?this._b.assignes.filter(t=>t!==e.id):[...this._b.assignes,e.id]})}
          >
            <kf-avatar .membre=${e} .taille=${24}></kf-avatar>${e.archive?A.archives.mention(e.prenom):e.prenom}
          </button>`})}
        <span class="mention ou-groupe">${A.fiche.ouGroupe}</span>
        ${[...e.groupes.values()].filter(e=>!e.archive||t.groupe===e.id).map(e=>{let n=t.groupe===e.id;return w`<button
            type="button"
            class="puce"
            data-groupe=${e.id}
            aria-pressed=${n?`true`:`false`}
            @click=${()=>this._maj({groupe:this._b.groupe===e.id?null:e.id})}
          >
            ${e.archive?A.archives.mention(e.nom):e.nom}
          </button>`})}
      </div>
      ${this._erreur(`assignes`)}
    </div>`}_champEcheance(){let e=this._b,t=this._aria(`echeance`),n=this._aria(`heure`);return w`<div class="champ-fiche">
      <label for="kf-fiche-echeance">${A.fiche.echeance}</label>
      <div class="ligne-echeance">
        <input
          id="kf-fiche-echeance"
          data-champ="echeance"
          class="champ"
          type="date"
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??E}
          .value=${X(e.echeanceDate)}
          @input=${e=>{let t=e.target.value;this._maj(t?{echeanceDate:t}:{echeanceDate:``,echeanceHeure:``})}}
        />
        <input
          data-champ="heure"
          class="champ"
          type="time"
          aria-label=${A.fiche.heure}
          ?disabled=${!e.echeanceDate&&!e.echeanceHeure}
          aria-invalid=${n.invalide}
          aria-describedby=${n.decrit??E}
          .value=${X(e.echeanceHeure)}
          @input=${e=>this._maj({echeanceHeure:e.target.value})}
        />
      </div>
      ${this._erreur(`echeance`)} ${this._erreur(`heure`)}
    </div>`}_champNature(){let{etat:e}=this.ctx,t=this._b,n=Zn(t,e),r=e.projets.get(t.projet),i=this.demande.mode===`edition`&&this._origine?.statut===`idee`,a=this.demande.mode===`creation`?A.fiche.natureProjet(r?.nom??``,A.natures[r?.nature_par_defaut??`coup_de_main`]):i&&!t.natureTouchee?A.fiche.natureIdee:A.fiche.natureTicket;return w`${this._radios(`kf-fiche-lbl-nature`,w`${A.fiche.nature} <span class="aide">· ${A.fiche.natureAide}</span>`,Sr,n,e=>e===`coup_de_main`?A.natures.coupDeMainEtoile:A.natures.obligatoire,e=>this._brouillon=$n(this._b,e),`nature`)}
      <span class="aide aide-nature">${a}</span>`}_champDescription(){let e=this._b,t=this._aria(`description`);return w`<div class="champ-fiche">
      <div class="tete-description">
        <label for="kf-fiche-description">${A.fiche.description}</label>
        <div class="onglets-description" role="tablist">
          ${[`ecrire`,`apercu`].map(e=>w`<button
              type="button"
              role="tab"
              aria-selected=${this._onglet===e?`true`:`false`}
              @click=${()=>this._onglet=e}
            >
              ${e===`ecrire`?A.fiche.ecrire:A.fiche.apercu}
            </button>`)}
        </div>
      </div>
      ${this._onglet===`ecrire`?w`<textarea
            id="kf-fiche-description"
            data-champ="description"
            class="champ"
            rows="4"
            maxlength=${Kn}
            aria-invalid=${t.invalide}
            aria-describedby=${t.decrit??E}
            .value=${X(e.description)}
            @input=${e=>this._maj({description:e.target.value})}
          ></textarea>`:w`<div class="description apercu-markdown" role="tabpanel">
            ${e.description.trim()?w`<kf-markdown .texte=${e.description}></kf-markdown>`:w`<span class="mention">${A.fiche.apercuVide}</span>`}
          </div>`}
      ${this._texteSauve===null?E:w`<div class="texte-sauve">
            <span class="etiquette-champ">${A.fiche.votreTexte}</span>
            <textarea class="champ" readonly rows="3" .value=${this._texteSauve}></textarea>
          </div>`}
      ${this._erreur(`description`)}
    </div>`}_champEtiquettes(){let e=this._b,t=this._aria(`etiquettes`),n=fr(this.ctx.etat).filter(t=>!e.etiquettes.includes(t));return w`<div class="champ-fiche">
      <label for="kf-fiche-etiquette" class="etiquette-champ">${A.fiche.etiquettes}</label>
      <div class="groupe-puces etiquettes">
        ${e.etiquettes.map(e=>w`<span class="puce-etiquette"
            >${e}<button
              type="button"
              class="retirer"
              aria-label=${A.fiche.retirerEtiquette(e)}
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
          placeholder=${A.fiche.nouvelleEtiquette}
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??E}
          .value=${X(this._saisieEtiquette)}
          @input=${e=>{let t=e.target.value;t.includes(`,`)?(this._saisieEtiquette=t,this._ajouterEtiquettes()):this._saisieEtiquette=t}}
          @keydown=${e=>{e.key===`Enter`&&(e.preventDefault(),this._ajouterEtiquettes())}}
        />
        <datalist id="kf-fiche-suggestions">
          ${n.map(e=>w`<option value=${e}></option>`)}
        </datalist>
        <button type="button" class="bouton petit" @click=${()=>this._ajouterEtiquettes()}>
          ${A.fiche.ajouterEtiquette}
        </button>
      </div>
      ${this._erreur(`etiquettes`)}
    </div>`}_repeter(){return w`<div class="champ-fiche">
      <span id="kf-fiche-lbl-repeter" class="etiquette-champ">${A.fiche.repeter}</span>
      <div class="ligne-repeter">
        <button
          type="button"
          class="bouton petit repeter"
          aria-disabled="true"
          aria-describedby="kf-fiche-lbl-repeter"
          @click=${e=>e.preventDefault()}
        >
          ${Tr}${A.fiche.uneFois}
        </button>
        <span class="badge-bientot">${A.fiche.bientot}</span>
        <span class="aide">${A.fiche.repeterAide}</span>
      </div>
    </div>`}_historique(){let e=this._origine;if(!e)return E;let t=e.cree_par?this.ctx.etat.membres.get(e.cree_par)?.prenom??null:null;return w`<p class="historique">
      ${A.fiche.historique(t,jt(e.cree_le),jt(e.maj_le),!!e.cree_par_systeme)}
    </p>`}_bandeaux(){let e=[];return this._disparu?e.push(w`<div class="bandeau erreur" role="alert">${A.fiche.disparu}</div>`):this._conflit&&e.push(w`<div class="bandeau alerte conflit-fiche" role="alert">
        <span
          >${A.fiche.modifieAilleurs}
          ${this._conflit===`refus`?w`<strong>${A.fiche.nonEnregistre}</strong>`:E}</span
        >
        <button type="button" class="bouton primaire" @click=${()=>this._recharger()}>
          ${A.fiche.recharger}
        </button>
      </div>`),this._global&&e.push(w`<div class="bandeau erreur erreur-globale" role="alert" tabindex="-1">
        <strong>${this._global.titre}</strong> ${this._global.texte}
      </div>`),e}_pied(){let e=this._confirmation;if(e){let t=A.fiche.confirmer,[n,r]=e===`ecarter`?[t.ecarter,t.boutonEcarter]:e===`archiver`?[t.archiver,t.boutonArchiver]:e===`abandonner`?[t.abandonner,t.boutonAbandonner]:[t.supprimer,t.boutonSupprimer];return w`<div class="fiche-pied">
        <kf-confirmation-inline
          .texte=${n}
          .libelle=${r}
          .danger=${e===`supprimer`||e===`abandonner`}
          .occupe=${this._envoi}
          .surConfirmer=${()=>e===`abandonner`?this.surFermer():void this._confirmer()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation-inline>
      </div>`}let t=this.demande.mode===`edition`&&!this.simplifie,n=t&&this._origine?.statut===`idee`,r=this._envoi||!this.ctx.actif,i=this._disparu;return w`<div class="fiche-pied">
      ${t&&!i?w`<button
              type="button"
              class="bouton texte-erreur"
              ?disabled=${r}
              @click=${()=>this._confirmation=`supprimer`}
            >
              ${A.fiche.supprimer}
            </button>
            ${n?w`<button
                  type="button"
                  class="bouton"
                  ?disabled=${r}
                  @click=${()=>this._confirmation=`ecarter`}
                >
                  ${A.fiche.ecarter}
                </button>`:w`<button
                  type="button"
                  class="bouton"
                  ?disabled=${r}
                  @click=${()=>this._confirmation=`archiver`}
                >
                  ${A.fiche.archiver}
                </button>`}`:E}
      <span class="espace"></span>
      <button type="button" class="bouton annuler" @click=${this._fermer}>
        ${i?A.actions.fermer:A.fiche.annuler}
      </button>
      ${n&&!i?w`<button type="button" class="bouton succes" ?disabled=${r} @click=${()=>void this._valider()}>
            ${A.fiche.valider}
          </button>`:E}
      ${i?E:w`<button type="submit" class="bouton primaire enregistrer" ?disabled=${r}>
            ${this._envoi?A.fiche.envoi:A.fiche.enregistrer}
          </button>`}
    </div>`}_corpsComplet(){let e=this._b;return w`${this._champTitre()}
    ${this._radios(`kf-fiche-lbl-colonne`,A.fiche.colonne,B,e.statut,e=>w`<span class="pastille" style=${z({background:W[e]})}></span
        >${A.colonnes[e]}`,e=>this._maj({statut:e}),`colonne`)}
    ${e.statut===`en_attente`?this._champAttente():E} ${this._champAssignes()}
    <div class="rang-fiche trois">
      ${this._champProjet(!1)} ${this._champEcheance()}
      ${this._radios(`kf-fiche-lbl-priorite`,A.fiche.priorite,Cr,e.priorite,e=>A.apercu.priorites[e],e=>this._maj({priorite:e}),`priorite`)}
    </div>
    <div class="champ-fiche bloc-nature">${this._champNature()}</div>
    <kf-selecteur-picto
      .valeur=${e.picto}
      .origine=${this._origine?.picto??null}
      .ouvert=${this.ouvrirIcones}
      .erreur=${this._erreurs.picto??``}
      .surChoisir=${e=>this._maj({picto:e})}
    ></kf-selecteur-picto>
    ${this._repeter()} ${this._champDescription()} ${this._champEtiquettes()}
    ${this.demande.mode===`edition`?this._historique():E}`}_corpsSimplifie(){let e=this.ctx.etat.reglages.enfants_creent_directement;return w`${this._champTitre()} ${this._champProjet(!1)}
      <kf-selecteur-picto
        .valeur=${this._b.picto}
        .ouvert=${this.ouvrirIcones}
        .erreur=${this._erreurs.picto??``}
        .surChoisir=${e=>this._maj({picto:e})}
      ></kf-selecteur-picto>
      ${e?w`<div class="champ-fiche">
            <span id="kf-fiche-lbl-choix" class="etiquette-champ">${A.fiche.choixIdee}</span>
            <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-fiche-lbl-choix">
              ${[`idee`,`moi`].map(e=>w`<button
                  type="button"
                  role="radio"
                  data-valeur=${e}
                  aria-checked=${this._choixIdee===e?`true`:`false`}
                  @click=${()=>this._choixIdee=e}
                >
                  ${e===`idee`?A.fiche.cestUneIdee:A.fiche.jeMenOccupe}
                </button>`)}
            </div>
          </div>`:E}`}_titreFiche(){return this.simplifie?this.ctx.etat.reglages.enfants_creent_directement&&this.demande.mode===`creation`&&this.demande.statut===`a_faire`?A.creation.nouveauTicket:A.creation.jaiUneIdee:this.demande.mode===`creation`?A.creation.nouveauTicket:A.fiche.titreFiche}render(){if(!this._brouillon)return E;let e=this.ctx.etat.projets.get(this._b.projet);return w`<dialog
      class=${[`fiche`,this.ctx.etroit?`plein-ecran`:``,this.simplifie?`simplifiee`:``].filter(Boolean).join(` `)}
      aria-labelledby="kf-fiche-titre"
      @cancel=${this._surAnnulation}
      @click=${e=>Kt(e)&&!this._confirmation&&this._fermerSiRienAPerdre()}
    >
      <form class="fiche-form" novalidate @submit=${e=>void this._enregistrer(e)}>
        <div class="fiche-tete">
          <span class="projet-fiche"
            ><span class="pastille" style=${z({background:G(e?.couleur)})}></span
            >${e?.nom??``}</span
          >
          <h2 id="kf-fiche-titre">${e?`· `:``}${this._titreFiche()}</h2>
          <button type="button" class="bouton-icone fermer" aria-label=${A.fiche.fermer} @click=${this._fermer}>
            ${wr}
          </button>
        </div>
        ${this._succes?w`<div class="fiche-corps"><p class="succes-idee" role="status">${this._succes}</p></div>`:w`<div class="fiche-corps">
                ${this._bandeaux()} ${this.simplifie?this._corpsSimplifie():this._corpsComplet()}
              </div>
              ${this._pied()}`}
      </form>
    </dialog>`}});var Er=`kanban_familial_vues`,Dr=1e4,Or=Symbol(`expiration`),kr=[`globale`,`projet`,`personne`],Ar=[`aucun`,`projet`,`personne`],jr=e=>e===null||Array.isArray(e)&&e.every(e=>typeof e==`string`);function Mr(e){if(!e||typeof e!=`object`)return null;let t=e;return typeof t.id!=`string`||!t.id||typeof t.nom!=`string`||t.nom.trim().length===0||t.nom.length>40||!kr.includes(t.type)||!Ar.includes(t.regroupement)||!jr(t.projets)||!jr(t.membres)||t.groupe!==null&&typeof t.groupe!=`string`||typeof t.epinglee!=`boolean`?null:{id:t.id,nom:t.nom,type:t.type,projets:t.projets,membres:t.membres,groupe:t.groupe,regroupement:t.regroupement,epinglee:t.epinglee}}function Nr(e){if(!e||typeof e!=`object`)return[];let t=e;if(t.version!==1||!Array.isArray(t.vues))return[];let n=[];for(let e of t.vues){let t=Mr(e);if(t&&!n.some(e=>e.id===t.id)&&n.push(t),n.length>=20)break}return n}function Pr(e){return{version:1,vues:[...e]}}function Fr(e,t){if(t.length>=20)return A.vues.tropDeVues;let n=e.trim();return n?n.length>40?A.vues.nomLong:null:A.vues.nomVide}function Ir(){try{if(typeof crypto<`u`&&typeof crypto.randomUUID==`function`)return crypto.randomUUID()}catch{}return`vue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}function Lr(e,t){return{id:Ir(),nom:e.trim(),type:t.type,projets:t.projets?[...t.projets]:null,membres:t.membres?[...t.membres]:null,groupe:t.groupe,regroupement:t.regroupement,epinglee:!1}}function Rr(e,t){return!e.membres?.some(e=>t.membres.get(e)?.archive)&&!(e.groupe&&t.groupes.get(e.groupe)?.archive)}function zr(e,t){let n=e.projets?.filter(e=>t.projets.has(e))??null,r=e.membres?.filter(e=>t.membres.has(e))??null,i=e.groupe&&t.groupes.has(e.groupe)?e.groupe:null;return{type:e.type,projets:n&&n.length?n:null,membres:r&&r.length?r:null,groupe:i,regroupement:e.regroupement,recherche:``}}var Br=class{connexion;stockageLocal;horloge;delai;_local=!1;_charge=!1;constructor(e,t,n=Fe,r=Dr){this.connexion=e,this.stockageLocal=t,this.horloge=n,this.delai=r}get local(){return this._local}get charge(){return this._charge}async charger(){if(this.connexion){let e=null;try{let t=new Promise(t=>{e=this.horloge.setTimeout(()=>t(Or),this.delai)}),n=await Promise.race([this.connexion.sendMessagePromise({type:`frontend/get_user_data`,key:Er}),t]);return n===Or?(console.warn(`Kanban familial : vues non lues (délai dépassé)`),null):(this._local=!1,this._charge=!0,Nr(n?.value))}catch(e){if(j(e)!==`unknown_command`)return console.warn(`Kanban familial : vues non lues`,e),null;console.warn(`Kanban familial : vues lues dans localStorage`,e)}finally{e!==null&&this.horloge.clearTimeout(e)}}return this._local=!0,this._charge=!0,this._chargerLocal()}async enregistrer(e){if(!this._charge)return!1;let t=Pr(e);if(!this._local&&this.connexion)try{return await this.connexion.sendMessagePromise({type:`frontend/set_user_data`,key:Er,value:t}),!0}catch(e){return console.warn(`Kanban familial : vues non enregistrées`,e),!1}try{return this.stockageLocal?(this.stockageLocal.setItem(Er,JSON.stringify(t)),!0):!1}catch{return!1}}_chargerLocal(){try{let e=this.stockageLocal?.getItem(Er);return e?Nr(JSON.parse(e)):[]}catch{return[]}}};L(`kf-menu-vues`,class extends R{static properties={vues:{attribute:!1},_nom:{state:!0},_erreur:{state:!0}};surEnregistrer=async()=>null;surOuvrir=()=>void 0;surEpingler=async()=>null;surSupprimer=async()=>null;surFermer=()=>void 0;constructor(){super(),this.vues=[],this._nom=``,this._erreur=``}firstUpdated(){Gt(this.querySelector(`dialog`)),this.querySelector(`input[name=nom]`)?.focus()}_fermer=e=>{e?.preventDefault(),this.surFermer()};async _enregistrer(e){e.preventDefault();let t=await this.surEnregistrer(this._nom);this._erreur=t??``,t||(this._nom=``)}async _agir(e,t){let n=await e(t);this._erreur=n??``}render(){return w`<dialog
      aria-labelledby="kf-titre-vues"
      @cancel=${this._fermer}
      @click=${e=>Kt(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-vues">${A.vues.menu}</h2>
        <form @submit=${this._enregistrer} style="display:flex;flex-direction:column;gap:8px">
          <label>
            ${A.vues.enregistrer}
            <input
              name="nom"
              type="text"
              maxlength=${50}
              placeholder=${A.vues.nom}
              aria-label=${A.vues.nom}
              .value=${this._nom}
              @input=${e=>this._nom=e.target.value}
            />
          </label>
          ${this._erreur?w`<span class="erreur" role="alert">${this._erreur}</span>`:E}
          <div class="boutons">
            <button type="submit" class="bouton primaire">${A.vues.valider}</button>
          </div>
        </form>
        ${this.vues.length===0?w`<p class="mention">${A.vues.aucune}</p>`:w`<ul class="liste-vues-enregistrees">
              ${this.vues.map(e=>w`<li data-vue=${e.id}>
                  <span class="nom">${e.nom}</span>
                  <button type="button" class="bouton petit ouvrir" @click=${()=>this.surOuvrir(e.id)}>
                    ${A.vues.ouvrir}
                  </button>
                  <button type="button" class="bouton petit epingler" @click=${()=>this._agir(this.surEpingler,e.id)}>
                    ${e.epinglee?A.vues.desepingler:A.vues.epingler}
                  </button>
                  <button type="button" class="bouton petit supprimer" @click=${()=>this._agir(this.surSupprimer,e.id)}>
                    ${A.vues.supprimer}
                  </button>
                </li>`)}
            </ul>`}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${A.vues.fermer}</button>
        </div>
      </div>
    </dialog>`}});function Vr(e,t){if(e.nature!==`coup_de_main`)return!1;let n=e=>t.membres.get(e)?.role===`enfant`;return!!(e.assignes.some(n)||e.groupe&&t.groupes.get(e.groupe)?.membres.some(n))}var Hr=w`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="2" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
  <rect x="7" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
</svg>`,Ur=w`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="1.5" y="2.5" width="9" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="none"></rect>
  <path d="M1.5 5h9M4 1v3M8 1v3" stroke="currentColor" stroke-width="1.3"></path>
</svg>`,Wr=w`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <path d="M6 1l5 9H1z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"></path>
  <path d="M6 5v2.2M6 8.6v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path>
</svg>`;L(`kf-carte`,class extends R{static properties={ctx:{attribute:!1},ticket:{attribute:!1},couloir:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean},prendre:{type:Boolean},fixe:{type:Boolean}};constructor(){super(),this.couloir=``,this.membreCouloir=null,this.perso=!1,this.prendre=!1,this.fixe=!1}_action(e,t){t.stopPropagation(),this.ctx.action({type:e,ticketId:this.ticket.id})}_ouvrir(){this.ctx.action({type:`apercu`,ticketId:this.ticket.id})}_surClic(e){e.target.closest(`button`)||this.querySelector(`[data-glisser]`)||this._ouvrir()}_surTouche(e){e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),this._ouvrir())}_avatars(){let{etat:e}=this.ctx,t=this.ticket;if(t.assignes.length===0)return t.groupe?w`<span class="groupe-a-prendre">${e.groupes.get(t.groupe)?.nom??t.groupe} · ${A.carte.aPrendre}</span>`:E;let n=t.assignes.slice(0,3),r=t.assignes.length-n.length,i=t.assignes.map(t=>e.membres.get(t)?.prenom??`?`).join(`, `);return w`<span class="avatars" title=${i}>
      ${n.map(t=>{let n=e.membres.get(t);return n?w`<kf-avatar .membre=${n} .taille=${28}></kf-avatar>`:E})}
      ${r>0?w`<span class="plus">${A.carte.plus(r)}</span>`:E}
      <span class="visuellement-cache">${i}</span>
    </span>`}_picto(){let e=this.ticket,t=Vt(e.picto);if(t===`emoji`)return w`<span class="picto" aria-hidden="true">${e.picto}</span>`;if(t===`mdi`&&e.picto)return w`<kf-icone class="picto" .icone=${e.picto} .repli=${e.picto.slice(4)}></kf-icone>`;let n=this.ctx.etat.projets.get(e.projet);return n?w`<kf-icone class="picto picto-projet" .icone=${n.icone}></kf-icone>`:E}_echeance(){let e=this.ticket,{maintenant:t}=this.ctx;if(e.statut===`fait`)return e.fait_le?w`<span class="echeance">${A.carte.faitLe(At(e.fait_le))}</span>`:E;if(!e.echeance)return E;if(Et(e,t)){let t=`${U(e.echeance.date)}${e.echeance.heure?` à ${e.echeance.heure}`:``}`;return w`<span class="echeance en-retard">${Wr}${A.carte.enRetard} · ${t}</span>`}return w`<span class="echeance">${Ur}${Nt(e.echeance,t)}</span>`}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r,glisse:i}=this.ctx,a=this.ticket,o=e.projets.get(a.projet),s=r.has(a.id),c=!this.fixe&&n&&!s&&!i&&V(t,a,a.statut),l=a.statut===`idee`,u=[`carte`,l?`idee`:``,a.statut===`fait`?`faite`:``,s?`envoi`:``,i?.ticketId===a.id?`source`:``].filter(Boolean).join(` `),d=a.cree_par?e.membres.get(a.cree_par):void 0,f=this.membreCouloir===null?[]:a.assignes.filter(e=>e!==this.membreCouloir).map(t=>e.membres.get(t)?.prenom).filter(e=>!!e),p=!n||s,m=t.ecranPartage,h=l&&pt(t,a),ee=this.perso&&ft(t,a),te=this.prendre&&dt(t,a,e),ne=l&&a.assignes.length===0?E:this._avatars(),g=this._echeance(),re=ne===E&&g===E?null:w`${ne} ${g}`;return w`<article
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
        <span class="pastille" style=${z({background:G(o?.couleur)})}></span>
        ${o?.nom??A.carte.projetInconnu}
        ${a.priorite===`haute`?w`<span class="prioritaire">${A.carte.prioritaire}</span>`:E}
      </span>
      <span class="ligne-titre-carte"
        >${this._picto()}<span class="titre">${a.titre}</span>${Vr(a,e)?w`<span class="etoile" role="img" aria-label=${A.natures.etoile} title=${A.natures.etoileTitre}
              >★</span
            >`:E}</span
      >
      ${a.statut===`en_attente`&&a.attente?w`<span class="attente"
            >${Hr}<span
              >${a.attente.motif}${a.attente.relance_le&&!Pt(a,this.ctx.maintenant)?` · ${A.carte.relance(U(a.attente.relance_le))}`:``}</span
            ></span
          >`:E}
      ${a.attente?.relance_le&&Pt(a,this.ctx.maintenant)?w`<span class="relance-echue">${A.carte.aRelancer(U(a.attente.relance_le))}</span>`:E}
      ${l?w`<span class="mention">
            ${d?w`<kf-avatar .membre=${d} .taille=${24}></kf-avatar>
                  ${A.carte.proposeePar(d.prenom)}`:A.carte.ideeProposee}
          </span>`:E}
      ${re?w`<span class="pied">${re}</span>`:E}
      ${f.length?w`<span class="mention">${A.carte.avec(f.join(`, `))}</span>`:E}
      ${h||ee||te?w`<span class="actions-carte">
            ${h?w`<button
                    type="button"
                    class="bouton succes petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`valider`,e)}
                  >
                    ${A.actions.valider}
                  </button>
                  <button
                    type="button"
                    class="bouton petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`ecarter`,e)}
                  >
                    ${A.actions.ecarter}
                  </button>`:E}
            ${ee?w`<button
                  type="button"
                  class="bouton petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`rendre`,e)}
                >
                  ${m?A.actions.rendreEcran:A.actions.rendre}
                </button>`:E}
            ${te?w`<button
                  type="button"
                  class="bouton primaire petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`prendre`,e)}
                >
                  ${m?A.actions.prendreEcran:A.actions.prendre}
                </button>`:E}
          </span>`:E}
    </article>`}}),L(`kf-a-prendre`,class extends R{static properties={ctx:{attribute:!1},groupe:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.tickets=[]}render(){let e=A.personne.aPrendre(this.groupe.nom);return w`<section class="bloc" aria-label=${e}>
      <div>
        <h2>${e}</h2>
        <span class="aide">${A.personne.aPrendreAide}</span>
      </div>
      <div class="liste">
        ${I(this.tickets,e=>e.id,e=>w`<kf-carte
            .ctx=${this.ctx}
            .ticket=${e}
            .couloir=${`prendre:${this.groupe.id}`}
            .prendre=${!0}
            .fixe=${!0}
          ></kf-carte>`)}
      </div>
    </section>`}}),L(`kf-a-valider`,class extends R{static properties={ctx:{attribute:!1},idees:{attribute:!1}};constructor(){super(),this.idees=[]}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=J(this.idees);return w`<section class="bloc a-valider" aria-labelledby="kf-titre-a-valider">
      <div class="tete-colonne">
        <h2 id="kf-titre-a-valider">${A.personne.aValider}</h2>
        <span class="nombre">${i.length}</span>
      </div>
      ${i.length===0?w`<span class="aide">${A.personne.rienAValider}</span>`:E}
      ${I(i,e=>e.id,i=>{let a=i.cree_par?e.membres.get(i.cree_par):void 0,o=!n||r.has(i.id)||!pt(t,i);return w`<div class="ligne-valider" data-ticket=${i.id}>
            <kf-avatar .membre=${a} .taille=${36}></kf-avatar>
            <button
              type="button"
              class="texte"
              style="border:0;background:none;padding:0;text-align:left"
              @click=${()=>this.ctx.action({type:`apercu`,ticketId:i.id})}
            >
              <span class="genre"
                >${a?A.personne.ideeDe(a.prenom):A.carte.ideeProposee}</span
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
              ${A.actions.valider}
            </button>
            <button
              type="button"
              class="bouton petit"
              ?disabled=${o}
              @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
            >
              ${A.actions.ecarter}
            </button>
            </span>
          </div>`})}
    </section>`}});function Gr(e,t){if(!vt(e.acteur,e.etat,[t]).length)return E;let n=e.acteur.profil===`parent`?A.creation.plusColonne(A.colonnes[t]):t===`idee`?A.creation.ideeColonne:A.creation.plusColonne(A.colonnes[t]);return w`<button
    type="button"
    class="bouton-plus"
    data-creer=${t}
    aria-label=${n}
    title=${n}
    ?disabled=${!e.actif}
    @click=${()=>e.action({type:`creer`,statut:t})}
  >
    +
  </button>`}L(`kf-colonne`,class extends R{static properties={ctx:{attribute:!1},statut:{type:String},tickets:{attribute:!1},zone:{type:String},couloir:{type:String},cellule:{type:Boolean},indication:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean}};constructor(){super(),this.tickets=[],this.zone=``,this.couloir=``,this.cellule=!1,this.indication=``,this.membreCouloir=null,this.perso=!1}render(){let{ctx:e,statut:t,tickets:n}=this,r=e.glisse,i=!!r?.zonesInterdites.has(this.zone),a=r?.cible?.zoneId===this.zone,o=null,s=!1;if(a&&r?.cible){let e=n.filter(e=>e.id!==r.ticketId);r.cible.index>=e.length?s=!0:o=e[r.cible.index].id}let c=A.colonnes[t],l=t===`en_cours`&&e.actif&&ct(e.acteur,e.etat);return w`<section
      class=${[`colonne`,this.cellule?`cellule`:``,i?`interdite`:``,a?`survolee`:``].filter(Boolean).join(` `)}
      aria-label=${c}
      data-zone=${this.zone}
      data-statut=${t}
      data-couloir=${this.couloir}
      data-defile
    >
      ${this.cellule?E:w`<div class="tete-colonne">
            <span
              class="pastille grande"
              style=${z({background:W[t]})}
            ></span>
            <h2>${c}</h2>
            <span class="nombre">${n.length}</span>
            ${this.indication?w`<span class="indication">${this.indication}</span>`:E}
            ${Gr(e,t)}
          </div>`}
      ${l?w`<span class="message-limite" role="note"
            >${A.erreurs.limiteMessage(e.etat.reglages.limite_en_cours)}</span
          >`:E}
      ${I(n,e=>`${this.couloir}:${e.id}`,t=>w`${o===t.id?w`<div class="emplacement" aria-hidden="true"></div>`:E}
          <kf-carte
            .ctx=${e}
            .ticket=${t}
            .couloir=${this.couloir}
            .membreCouloir=${this.membreCouloir}
            .perso=${this.perso}
          ></kf-carte>`)}
      ${s?w`<div class="emplacement" aria-hidden="true"></div>`:E}
    </section>`}});function Kr(e,t){return t===`idee`?A.indications.idee:t===`fait`&&e.etat.reglages.archiver_fait?A.indicationFait(e.etat.reglages.archiver_fait_apres_jours):``}L(`kf-tableau`,class extends R{static properties={ctx:{attribute:!1},tickets:{attribute:!1},couloirs:{attribute:!1},statuts:{attribute:!1}};constructor(){super(),this.tickets=[],this.couloirs=null,this.statuts=B}_teteCouloir(e){if(e.type===`membre`&&e.membre){let t=e.membre?Mn(this.ctx.etat,e.membre.id):null;return w`<div class="tete-couloir" role="rowheader">
        <span class="nom"><kf-avatar .membre=${e.membre} .taille=${32}></kf-avatar>${e.titre}</span>
        ${t?w`<span class="badge-en-cours ${t.atteint?`atteint`:``}"
              >${A.personne.enCours(t.n,t.limite)}</span
            >`:E}
      </div>`}return e.type===`groupe`?w`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><kf-avatar .pointille=${!0} .texte=${Jt(e.groupe?.nom??`?`)} .taille=${32}></kf-avatar
          >${e.titre}</span
        >
      </div>`:e.type===`projet`&&e.projet?w`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><span class="pastille grande" style=${z({background:G(e.projet.couleur)})}></span
          >${e.titre}</span
        >
        ${e.archive?w`<span class="mention">${A.carte.archive}</span>`:E}
      </div>`:w`<div class="tete-couloir" role="rowheader"><span class="nom">${e.titre}</span></div>`}_colonnes(){let e=En(this.tickets);return w`<div class="defile-horizontal" data-defile>
      <div class="grille" style=${z({gridTemplateColumns:`repeat(${this.statuts.length}, minmax(180px, 1fr))`})}>
        ${this.statuts.map(t=>w`<kf-colonne
            .ctx=${this.ctx}
            .statut=${t}
            .tickets=${e[t]}
            .zone=${`:${t}`}
            .couloir=${``}
            .indication=${Kr(this.ctx,t)}
          ></kf-colonne>`)}
      </div>
    </div>`}render(){if(!this.couloirs)return this._colonnes();let e=En([...new Map(this.couloirs.flatMap(e=>e.tickets.map(e=>[e.id,e]))).values()]),t=this.ctx.acteur;return w`<div class="defile-horizontal" data-defile>
      <div
        class="couloirs"
        role="table"
        aria-label=${A.filtres.couloirs}
        style=${z({gridTemplateColumns:`130px repeat(${this.statuts.length}, minmax(150px, 1fr))`})}
      >
        <div class="tete-colonnes" role="row">
          <span role="columnheader"></span>
          ${this.statuts.map(t=>w`<span role="columnheader"
              ><span class="pastille grande" style=${z({background:W[t]})}></span
              >${A.colonnes[t]}<span class="nombre">${e[t].length}</span>${Gr(this.ctx,t)}</span
            >`)}
        </div>
        ${I(this.couloirs,e=>e.cle,e=>{let n=En(e.tickets),r=e.type===`membre`?e.membre?.id??null:null;return w`<div class="couloir" role="row" aria-label=${e.titre}>
              ${this._teteCouloir(e)}
              ${this.statuts.map(i=>w`<kf-colonne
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
    </div>`}});function qr(e,t){let{etat:n,acteur:r}=e,i=Rn(n),a=i.map(e=>e.id),o=vn(t,r),s=t.groupe===null?t.membres:null,c=t=>e.action({type:`vue`,vue:t});return w`<div class="filtres" role="group" aria-label=${A.filtres.afficher}>
    <span class="etiquette-filtre">${A.filtres.afficher}</span>
    <div class="groupe-puces">
      ${r.membreId?w`<button
            type="button"
            class="puce"
            aria-pressed=${o?`true`:`false`}
            @click=${()=>c(gn(r.membreId))}
          >
            ${A.vues.mesTaches}
          </button>`:E}
      ${Bn(n).map(e=>w`<button
          type="button"
          class="puce"
          aria-pressed=${t.groupe===e.id?`true`:`false`}
          @click=${()=>c(_n(e.id))}
        >
          ${e.nom}
        </button>`)}
      <span class="separateur"></span>
      ${i.map(e=>w`<button
          type="button"
          class="puce"
          aria-pressed=${!o&&s?.includes(e.id)?`true`:`false`}
          @click=${()=>{let n=Vn(o?[]:s??[],e.id,a);c({...t,groupe:null,membres:n??a})}}
        >
          <kf-avatar .membre=${e} .taille=${28}></kf-avatar>${e.prenom}
        </button>`)}
    </div>
    <span class="compteur">${A.filtres.tousLesProjets}</span>
  </div>`}L(`kf-vue-personne`,class extends R{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.visibles=[],this.tickets=[]}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r}=e,i=vn(t,r),a=wn(t,n)??[...n.membres.keys()],o=kn(this.tickets,n,{membres:a,garderVides:!0,complets:!1}),s=this.visibles.filter(e=>e.statut===`idee`);return w`${qr(e,t)}
      ${i&&r.membreId?w`<div class="titre-mes-taches">
            <h2>${A.vues.mesTaches}</h2>
            <span class="mention">${Nn(this.visibles,r.membreId)}</span>
          </div>`:E}
      ${i&&r.profil===`parent`?w`<kf-a-valider .ctx=${e} .idees=${s}></kf-a-valider>`:E}
      ${jn(n,t,this.visibles).map(t=>w`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`)}
      <kf-tableau .ctx=${e} .tickets=${this.tickets} .couloirs=${o}></kf-tableau>`}});var Jr=w`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M4 3l9 5-9 5z" fill="currentColor"></path>
</svg>`,Yr=w`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 8.5l3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;function Xr(e){return e?B.filter(e=>e!==`idee`):[...B]}L(`kf-mobile`,class extends R{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1},onglet:{type:String}};constructor(){super(),this.visibles=[],this.tickets=[],this.onglet=`en_cours`}_boutonRapide(e){let{acteur:t,etat:n,actif:r,enEnvoi:i}=this.ctx;if(!t.membreId||!e.assignes.includes(t.membreId))return E;let a=!r||i.has(e.id);return e.statut===`a_faire`&&V(t,e,`en_cours`)&&!lt(t,e,`en_cours`,n)?w`<button
        type="button"
        class="bouton-rapide go"
        aria-label=${`${A.actions.goLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`en_cours`})}
      >
        ${Jr}${A.actions.go}
      </button>`:e.statut===`en_cours`&&V(t,e,`fait`)?w`<button
        type="button"
        class="bouton-rapide fini"
        aria-label=${`${A.actions.finiLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`fait`})}
      >
        ${Yr}${A.actions.fini}
      </button>`:E}_flottant(e){let{ctx:t}=this,n=vt(t.acteur,t.etat,B);if(!n.length)return E;let r=n.includes(e)?e:n[0];return w`<button
      type="button"
      class="bouton-flottant"
      data-creer=${r}
      aria-label=${t.acteur.profil===`parent`?A.creation.nouveauTicket:A.creation.jaiUneIdee}
      ?disabled=${!t.actif}
      @click=${()=>t.action({type:`creer`,statut:r})}
    >
      +
    </button>`}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r,glisse:i}=e,a=vn(t,r),o=Xr(a),s=o.includes(this.onglet)?this.onglet:o[0],c=En(this.tickets),l=c[s],u=`mobile:${s}`,d=null,f=!1;if(i?.cible?.zoneId===u){let e=l.filter(e=>e.id!==i.ticketId);i.cible.index>=e.length?f=!0:d=e[i.cible.index].id}let p=this.visibles.filter(e=>e.statut===`idee`),m=t.projets?.[0]??null;return w`${t.type===`personne`&&!a?qr(e,t):E}
      ${t.type===`projet`?w`<div class="onglets-projets" role="tablist" aria-label=${A.projet.onglets}>
            ${Y(n).map(n=>w`<button
                type="button"
                role="tab"
                aria-selected=${n.id===m?`true`:`false`}
                @click=${()=>e.action({type:`vue`,vue:{...t,projets:[n.id]}})}
              >
                <span class="pastille" style=${z({background:G(n.couleur)})}></span>${n.nom}
                <span class="nombre-ouverts">${In(this.visibles,n.id)}</span>
              </button>`)}
          </div>`:E}
      ${a&&r.profil===`parent`?w`<kf-a-valider .ctx=${e} .idees=${p}></kf-a-valider>`:E}
      ${t.type===`personne`?jn(n,t,this.visibles).map(t=>w`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`):E}
      ${a&&r.membreId?w`<div class="titre-mes-taches">
            <h2>${A.vues.mesTaches}</h2>
            <span class="mention">${Nn(this.visibles,r.membreId)}</span>
          </div>`:E}
      <div class="onglets-colonnes" role="tablist" aria-label=${A.mobile.colonnes}>
        ${o.map(t=>{let n=`onglet:${t}`;return w`<button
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
              ><span class="pastille" style=${z({background:W[t]})}></span>
              ${A.colonnesCourtes[t]}</span
            >
            <span class="nombre">${c[t].length}</span>
          </button>`})}
      </div>
      <div
        class="liste-mobile"
        role="tabpanel"
        aria-label=${A.colonnes[s]}
        data-zone=${u}
        data-statut=${s}
        data-couloir=""
      >
        ${I(l,e=>e.id,t=>w`${d===t.id?w`<div class="emplacement" aria-hidden="true"></div>`:E}
            <div class="ligne-mobile">
              <kf-carte .ctx=${e} .ticket=${t} .perso=${!0}></kf-carte>
              ${this._boutonRapide(t)}
            </div>`)}
        ${f?w`<div class="emplacement" aria-hidden="true"></div>`:E}
        ${l.length===0?w`<div class="vide">${A.mobile.vide}</div>`:E}
      </div>
      ${this._flottant(s)}`}});var Zr=/^person\.[a-z0-9_]+$/;function Qr(e){return Zr.test(e)}function $r(e){return e?Object.entries(e).filter(([e])=>Zr.test(e)).map(([e,t])=>{let n=t?.attributes??{};return{entityId:e,nom:typeof n.friendly_name==`string`?n.friendly_name:e,utilisateurId:typeof n.user_id==`string`?n.user_id:null}}).sort((e,t)=>e.nom.localeCompare(t.nom,`fr`)):null}function ei(e,t){let n=A.parametres.membres.raisons;return t.map(t=>{let r=null;return e&&t.id===e.utilisateur_id?r=null:t.raisons.includes(`inexistant`)?r=n.inexistant:t.ecran?r=n.ecran:t.actif?t.membre_id&&t.membre_id!==e?.id&&(r=n.lie):r=n.desactive,{id:t.id,nom:t.nom,raison:r}})}function ti(e,t,n){if(!e?.utilisateurId)return null;let r=ei(t,n).find(t=>t.id===e.utilisateurId);return r&&r.raison===null?r.id:null}function ni(e,t){return e.assignes.includes(t)||e.pris_par===t||e.cree_par===t}function ri(e,t){for(let n of e.tickets.values())if(ni(n,t))return!0;return!1}function ii(e,t){for(let n of e.tickets.values())if(n.groupe===t)return!0;return!1}function ai(e,t){return J([...e.tickets.values()].filter(e=>e.statut!==`fait`&&e.assignes.includes(t)))}function oi(e,t){return J([...e.tickets.values()].filter(e=>e.statut!==`fait`&&e.groupe===t))}function si(e,t){if(!e)return null;for(let[n,r]of Object.entries(e))if(n.startsWith(`todo.`)&&r?.attributes?.projet_id===t)return n;return null}function ci(e,t){let n=0;for(let r of e.tickets.values())r.projet===t&&r.statut!==`fait`&&(n+=1);return n}var li=[`#c2410c`,`#1d4ed8`,`#7e22ce`,`#be185d`,`#4f46e5`,`#b45309`,`#0891b2`,`#65a30d`];function ui(e,t){let n={};for(let r of Object.keys(t))JSON.stringify(t[r])!==JSON.stringify(e[r])&&(n[r]=t[r]);return n}function Z(e,t){let n=j(e);if(n===3)return{champs:{},global:`${A.erreurs.connexionPerdue} : ${A.erreurs.actionPerdue}`};let r=ze(e)??A.erreurs.inattendue,i={};if(n===`invalid_format`)for(let n of Re(e)){let e=n.replace(/\[\d+\]/g,``).split(`.`)[0];t.includes(e)&&(i[e]??=r)}return{champs:i,global:Object.keys(i).length?null:r}}function di(e){if(!e?.length)return E;let t=A.parametres,n=e.length-5;return w`<div class="liste-ouverts">
    <span>${t.ouvertsAReassigner}</span>
    <ul>
      ${e.slice(0,5).map(e=>w`<li>${e}</li>`)}
      ${n>0?w`<li class="mention">${t.etAutres(n)}</li>`:E}
    </ul>
  </div>`}function Q(e,t){return t?w`<span class="erreur-champ" id=${e}>${t}</span>`:E}function fi(e,t,n,r){return w`<div class="champ-fiche">
    <span id=${e} class="etiquette-champ">${A.parametres.membres.couleur}</span>
    <div class="palette" role="radiogroup" aria-labelledby=${e}>
      ${li.map(e=>w`<button
          type="button"
          role="radio"
          class="pastille-couleur"
          aria-checked=${e===t?`true`:`false`}
          aria-label=${e}
          style=${z({background:e})}
          @click=${()=>n(e)}
        ></button>`)}
      <input
        type="color"
        class="couleur-libre"
        aria-label=${A.parametres.membres.couleurLibre}
        .value=${t}
        @input=${e=>n(e.target.value)}
      />
    </div>
    ${Q(`${e}-erreur`,r)}
  </div>`}L(`kf-param-archives`,class extends R{static properties={ctx:{attribute:!1},_ouvert:{state:!0},_erreur:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._ouvert=!1,this._erreur=null,this._envoi=null}deplier(){this._ouvert=!0}async _reactiver(e,t,n){this._envoi=n,this._erreur=null;try{await this.appel(e,{...t,archive:!1})}catch(e){this._erreur=Z(e,[]).global}finally{this._envoi=null}}render(){let e=A.parametres.archives,{etat:t}=this.ctx,n=[...t.membres.values()].filter(e=>e.archive),r=[...t.groupes.values()].filter(e=>e.archive),i=n.length+r.length;if(!i)return E;let a=A.parametres.membres;return w`<section class="carte-param archives" aria-labelledby="kf-param-archives">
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
      ${this._ouvert?w`<div id="kf-param-archives-liste" class="liste-archives">
            <p class="aide">${e.aide}</p>
            ${this._erreur?w`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:E}
            ${n.length?w`<h3 class="sous-titre-param">${e.membres}</h3>
                  ${n.map(t=>w`<div class="ligne-param archive-grise" data-membre-archive=${t.id}>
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
                        ${A.parametres.reactiver}
                      </button>
                    </div>`)}`:E}
            ${r.length?w`<h3 class="sous-titre-param">${e.groupes}</h3>
                  ${r.map(t=>w`<div class="ligne-param archive-grise" data-groupe-archive=${t.id}>
                      <span class="nom-param">${t.nom}</span>
                      <button
                        type="button"
                        class="bouton petit reactiver"
                        aria-label=${e.reactiverNom(t.nom)}
                        ?disabled=${this._envoi!==null||!this.ctx.actif}
                        @click=${()=>void this._reactiver(`groupe/archiver`,{groupe_id:t.id},`groupe:${t.id}`)}
                      >
                        ${A.parametres.reactiver}
                      </button>
                    </div>`)}`:E}
          </div>`:E}
    </section>`}}),L(`kf-param-groupes`,class extends R{static properties={ctx:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_archivage:{state:!0},_refus:{state:!0},_ouverts:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,this._envoi=!1}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.groupes.get(e);this._edition=e,this._form=t?{nom:t.nom,membres:[...t.membres]}:{nom:``,membres:[]}}async _executer(e,t=null){this._envoi=!0,this._global=null,this._refus=null,this._ouverts=null;try{return await e(),!0}catch(e){let n=Z(e,[`nom`,`membres`]);return this._erreurs=n.champs,this._global=n.global,t&&j(e)===`conflict`&&(this._refus=t),!1}finally{this._envoi=!1}}demanderArchivage(e){this.ouvrir(e),this._archivage=!0}async _archiver(){let e=this._edition;e&&e!==`nouveau`&&(this._archivage=!1,await this._executer(()=>this.appel(`groupe/archiver`,{groupe_id:e,archive:!0}),`archiver`)?this.ouvrir(null):this._refus===`archiver`&&(this._ouverts=oi(this.ctx.etat,e).map(e=>e.titre)))}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;let r=t.nom.trim();if(!r){this._erreurs={nom:A.parametres.nomVide};return}let i;if(n===`nouveau`)i=await this._executer(()=>this.appel(`groupe/creer`,{nom:r,membres:t.membres}));else{let e=this.ctx.etat.groupes.get(n);if(!e)return;let a={};if(r!==e.nom&&(a.nom=r),e.regle_auto===null&&JSON.stringify(t.membres)!==JSON.stringify(e.membres)&&(a.membres=t.membres),!Object.keys(a).length){this.ouvrir(null);return}i=await this._executer(()=>this.appel(`groupe/modifier`,{groupe_id:n,...a}))}i&&this.ouvrir(null)}async _supprimer(){let e=this._edition;e&&(this._confirmation=!1,await this._executer(()=>this.appel(`groupe/supprimer`,{groupe_id:e}),`supprimer`)&&this.ouvrir(null))}_regle(e){let t=A.parametres.groupes.regles;return e.regle_auto?t[e.regle_auto]:t.libre}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return E;let n=A.parametres.groupes,r=t===`nouveau`?null:this.ctx.etat.groupes.get(t)??null,i=r?.regle_auto!=null;return w`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?w`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${di(this._ouverts)}
            ${this._refus===`supprimer`&&r&&!i?w`<span class="aide">${n.refusAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${()=>this._archivage=!0}>
                    ${A.parametres.archiver}
                  </button>`:E}
          </div>`:E}
      ${i?w`<p class="aide">${n.parDefaut}</p>`:E}
      <div class="champ-fiche">
        <label for="kf-groupe-nom">${n.nom}</label>
        <input
          id="kf-groupe-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom?`true`:`false`}
          .value=${X(e.nom)}
          @input=${e=>this._form={...this._form,nom:e.target.value}}
        />
        ${Q(`kf-groupe-nom-erreur`,this._erreurs.nom)}
      </div>
      ${i?E:w`<fieldset class="champ-fiche cases">
            <legend class="etiquette-champ">${n.membres}</legend>
            ${Rn(this.ctx.etat).map(t=>w`<label class="case-membre">
                <input
                  type="checkbox"
                  .checked=${e.membres.includes(t.id)}
                  @change=${e=>{let n=e.target.checked;this._form={...this._form,membres:n?[...this._form.membres,t.id]:this._form.membres.filter(e=>e!==t.id)}}}
                />
                <kf-avatar .membre=${t} .taille=${24}></kf-avatar>${t.prenom}
              </label>`)}
          </fieldset>`}
      ${r&&!i&&ii(this.ctx.etat,r.id)?w`<p class="aide">${n.refusAide}</p>`:E}
      ${this._archivage?w`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${n.confirmerArchivage(r?.nom??``)}
            .libelle=${A.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._archiver()}
            .surAnnuler=${()=>this._archivage=!1}
          ></kf-confirmation-inline>`:this._confirmation?w`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.nom??``)}
            .libelle=${A.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:w`<div class="boutons">
            ${r&&!i?w`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._confirmation=!0}>
                  ${A.parametres.supprimer}
                </button>
                <button type="button" class="bouton archiver" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._archivage=!0}>
                  ${A.parametres.archiver}
                </button>`:E}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${A.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${A.parametres.enregistrer}</button>
          </div>`}
    </form>`}render(){let e=A.parametres.groupes,{etat:t}=this.ctx;return w`<section class="carte-param" aria-labelledby="kf-param-groupes">
      <div class="tete-param">
        <h2 id="kf-param-groupes">${e.titre}</h2>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${()=>this.ouvrir(`nouveau`)}>${e.creer}</button>
      </div>
      ${this._edition===`nouveau`?this._formulaire():E}
      ${zn(t).map(n=>w`<div class="ligne-param" data-groupe=${n.id}>
            <span class="nom-param">${n.nom}</span>
            <span class="avatars">
              ${n.membres.map(e=>{let n=t.membres.get(e);return n?w`<kf-avatar .membre=${n} .taille=${26}></kf-avatar>`:E})}
            </span>
            <span class="detail-param">${this._regle(n)}</span>
            <button
              type="button"
              class="bouton petit"
              aria-expanded=${this._edition===n.id?`true`:`false`}
              aria-label=${e.modifierNom(n.nom)}
              @click=${()=>this.ouvrir(n.id)}
            >
              ${A.parametres.modifier}
            </button>
          </div>
          ${this._edition===n.id?this._formulaire():E}`)}
    </section>`}});var pi=[`prenom`,`role`,`couleur`,`avatar`,`person`,`utilisateur_id`];L(`kf-param-membres`,class extends R{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},personnes:{attribute:!1},destinataires:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_archivage:{state:!0},_refus:{state:!0},_ouverts:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this.utilisateurs=null,this.personnes=null,this.destinataires=null,this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,this._envoi=!1}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.membres.get(e);this._edition=e,this._form=t?{prenom:t.prenom,role:t.role,couleur:t.couleur,avatar:t.avatar,person:t.person,utilisateur_id:t.utilisateur_id}:{prenom:``,role:`enfant`,couleur:li[[...this.ctx.etat.membres.values()].length%li.length],avatar:null,person:null,utilisateur_id:null}}async supprimerDirectement(e){this.ouvrir(e),await this._supprimer()}demanderArchivage(e){this.ouvrir(e),this._archivage=!0}async archiverDirectement(e){this.ouvrir(e),await this._archiver()}_maj(e){this._form&&={...this._form,...e}}async _executer(e,t=null){this._envoi=!0,this._global=null,this._refus=null,this._ouverts=null;try{return await e(),!0}catch(e){let n=Z(e,pi);return this._erreurs=n.champs,this._global=n.global,t&&j(e)===`conflict`&&(this._refus=t),!1}finally{this._envoi=!1}}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;if(!t.prenom.trim()){this._erreurs={prenom:A.parametres.membres.prenomVide};return}if(t.person&&!Qr(t.person)){this._erreurs={person:A.parametres.membres.personneTexte};return}let r;if(n===`nouveau`){let e={prenom:t.prenom.trim(),role:t.role,couleur:t.couleur};t.person&&(e.person=t.person),t.utilisateur_id&&t.role===`parent`&&(e.utilisateur_id=t.utilisateur_id),r=await this._executer(()=>this.appel(`membre/creer`,e))}else{let e=this.ctx.etat.membres.get(n);if(!e)return;let i=ui(e,{...t,prenom:t.prenom.trim()});if(!Object.keys(i).length){this.ouvrir(null);return}r=await this._executer(()=>this.appel(`membre/modifier`,{membre_id:n,...i}))}r&&this.ouvrir(null)}async _supprimer(){let e=this._edition;e&&e!==`nouveau`&&(this._confirmation=!1,await this._executer(()=>this.appel(`membre/supprimer`,{membre_id:e}),`supprimer`)&&this.ouvrir(null))}async _archiver(){let e=this._edition;e&&e!==`nouveau`&&(this._archivage=!1,await this._executer(()=>this.appel(`membre/archiver`,{membre_id:e,archive:!0}),`archiver`)?this.ouvrir(null):this._refus===`archiver`&&(this._ouverts=ai(this.ctx.etat,e).map(e=>e.titre)))}_champCompte(e,t){let n=this._form,r=A.parametres.membres;if(n.role===`enfant`)return w`<div class="champ-fiche">
        <span class="etiquette-champ">${r.compte}</span>
        <span class="aide">${r.enfantSansCompte}</span>
        ${n.utilisateur_id?w`<span class="ligne-lien"
              >${r.lieA(this.utilisateurs?.find(e=>e.id===n.utilisateur_id)?.nom??n.utilisateur_id)}
              <button type="button" class="bouton petit" ?disabled=${e} @click=${()=>this._maj({utilisateur_id:null})}>
                ${r.delier}
              </button></span
            >`:E}
      </div>`;let i=ei(t,this.utilisateurs??[]);return w`<div class="champ-fiche">
      <label for="kf-membre-compte">${r.compte}</label>
      <select
        id="kf-membre-compte"
        class="champ"
        ?disabled=${e||this.utilisateurs===null}
        aria-invalid=${this._erreurs.utilisateur_id?`true`:`false`}
        aria-describedby=${this._erreurs.utilisateur_id?`kf-membre-compte-erreur`:E}
        .value=${X(n.utilisateur_id??``)}
        @change=${e=>this._maj({utilisateur_id:e.target.value||null})}
      >
        <option value="" ?selected=${!n.utilisateur_id}>${r.aucunCompte}</option>
        ${i.map(e=>w`<option value=${e.id} ?disabled=${e.raison!==null} ?selected=${e.id===n.utilisateur_id}>
            ${e.nom}${e.raison?` (${e.raison})`:``}
          </option>`)}
      </select>
      ${this.utilisateurs===null?w`<span class="aide">${A.parametres.chargement}</span>`:E}
      ${Q(`kf-membre-compte-erreur`,this._erreurs.utilisateur_id)}
    </div>`}_champPersonne(e,t){let n=this._form,r=A.parametres.membres,i=this._erreurs.person;return this.personnes===null?w`<div class="champ-fiche">
        <label for="kf-membre-personne">${r.personne}</label>
        <input
          id="kf-membre-personne"
          class="champ mono"
          placeholder=${r.personneTexte}
          aria-invalid=${i?`true`:`false`}
          .value=${X(n.person??``)}
          @input=${e=>this._maj({person:e.target.value.trim()||null})}
        />
        ${Q(`kf-membre-personne-erreur`,i)}
      </div>`:w`<div class="champ-fiche">
      <label for="kf-membre-personne">${r.personne}</label>
      <select
        id="kf-membre-personne"
        class="champ"
        aria-invalid=${i?`true`:`false`}
        .value=${X(n.person??``)}
        @change=${r=>{let i=r.target.value||null,a=this.personnes?.find(e=>e.entityId===i),o=e||n.role!==`parent`?null:ti(a,t,this.utilisateurs??[]);this._maj(o?{person:i,utilisateur_id:o}:{person:i})}}
      >
        <option value="" ?selected=${!n.person}>${r.aucune}</option>
        ${this.personnes.map(e=>w`<option value=${e.entityId} ?selected=${e.entityId===n.person}>${e.nom} (${e.entityId})</option>`)}
      </select>
      ${Q(`kf-membre-personne-erreur`,i)}
    </div>`}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return E;let n=A.parametres.membres,r=t===`nouveau`?null:this.ctx.etat.membres.get(t)??null,i=r!==null&&r.id===this.ctx.acteur.membreId,a=r?ri(this.ctx.etat,r.id):!1,o={id:`apercu`,prenom:e.prenom||`?`,role:e.role,couleur:e.couleur,avatar:null,person:null,utilisateur_id:null,archive:!1},s=this._refus===`supprimer`&&r!==null&&!i;return w`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?w`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${di(this._ouverts)}
            ${s?w`<span class="aide">${n.historiqueAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${()=>this._archivage=!0}>
                    ${A.parametres.archiver}
                  </button>`:E}
          </div>`:E}
      ${i?w`<p class="aide">${n.soiMeme}</p>`:E}
      <div class="champ-fiche">
        <label for="kf-membre-prenom">${n.prenom}</label>
        <input
          id="kf-membre-prenom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.prenom?`true`:`false`}
          aria-describedby=${this._erreurs.prenom?`kf-membre-prenom-erreur`:E}
          .value=${X(e.prenom)}
          @input=${e=>this._maj({prenom:e.target.value})}
        />
        ${Q(`kf-membre-prenom-erreur`,this._erreurs.prenom)}
      </div>
      <div class="champ-fiche">
        <span id="kf-membre-lbl-role" class="etiquette-champ">${n.role}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-membre-lbl-role">
          ${[`parent`,`enfant`].map(t=>w`<button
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
      ${fi(`kf-membre-couleur`,e.couleur,e=>this._maj({couleur:e}),this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-membre-lbl-avatar" class="etiquette-champ">${n.avatar}</span>
        <div class="choix-avatar" role="radiogroup" aria-labelledby="kf-membre-lbl-avatar">
          <button type="button" role="radio" class="avatar-choix" aria-checked=${e.avatar===null?`true`:`false`} @click=${()=>this._maj({avatar:null})}>
            <kf-avatar .membre=${o} .taille=${40}></kf-avatar>${n.initiales}
          </button>
          ${r?.avatar?w`<button type="button" role="radio" class="avatar-choix" aria-checked=${e.avatar===r.avatar?`true`:`false`} @click=${()=>this._maj({avatar:r.avatar})}>
                <kf-avatar .membre=${r} .taille=${40}></kf-avatar>${n.avatarActuel}
              </button>`:E}
          <div class="kawaii" aria-disabled="true">
            <span class="etiquette-champ">${n.kawaii}</span>
            <span class="badge-bientot">${A.fiche.bientot}</span>
            <span class="aide">${n.kawaiiAide}</span>
          </div>
        </div>
      </div>
      ${this._champPersonne(i,r)} ${this._champCompte(i,r)}
      ${a?w`<p class="aide">${n.historique}</p>`:E}
      ${this._archivage?w`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${n.confirmerArchivage(r?.prenom??``)}
            .libelle=${A.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._archiver()}
            .surAnnuler=${()=>this._archivage=!1}
          ></kf-confirmation-inline>`:this._confirmation?w`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.prenom??``)}
            .libelle=${A.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:w`<div class="boutons">
            ${r?w`<button type="button" class="bouton texte-erreur" ?disabled=${i||this._envoi||!this.ctx.actif} title=${i?n.soiMeme:``} @click=${()=>this._confirmation=!0}>
                  ${A.parametres.supprimer}
                </button>
                <button
                  type="button"
                  class="bouton archiver"
                  ?disabled=${i||this._envoi||!this.ctx.actif}
                  title=${i?n.soiArchiver:``}
                  @click=${()=>this._archivage=!0}
                >
                  ${A.parametres.archiver}
                </button>`:E}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${A.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${A.parametres.enregistrer}</button>
          </div>`}
    </form>`}_telephones(e){if(e.role!==`parent`||this.destinataires===null)return E;let t=this.destinataires.find(t=>t.membre_id===e.id)?.cibles.length??0,n=A.parametres.membres;return w`<span class="notif-membre">${t?n.telephones(t):n.aucunTelephone}</span>`}render(){let e=A.parametres.membres,t=Rn(this.ctx.etat);return w`<section class="carte-param" aria-labelledby="kf-param-membres">
      <div class="tete-param">
        <h2 id="kf-param-membres">${e.titre}</h2>
        <span class="nombre">${t.length}</span>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${()=>this.ouvrir(`nouveau`)}>${e.ajouter}</button>
      </div>
      ${this._edition===`nouveau`?w`<div class="ligne-param ouverte"><strong>${e.nouveau}</strong></div>${this._formulaire()}`:E}
      ${t.map(t=>w`<div class="ligne-param" data-membre=${t.id}>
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
              ${A.parametres.modifier}
            </button>
          </div>
          ${this._edition===t.id?this._formulaire():E}`)}
    </section>`}});function mi(e){return`notifier_${e}`}function hi(e,t){return e.etat.reglages[mi(t)]!==!1}L(`kf-param-notifications`,class extends R{static properties={ctx:{attribute:!1},destinataires:{attribute:!1},erreurDestinataires:{type:Boolean},_erreurs:{state:!0},_tests:{state:!0}};appel=()=>Promise.resolve();tester=()=>Promise.resolve({envoyees:[],erreurs:[]});constructor(){super(),this.destinataires=null,this.erreurDestinataires=!1,this._erreurs={},this._tests={}}async _envoyer(e,t,n){this._erreurs={...this._erreurs,[e]:void 0};try{await this.appel(t,n)}catch(t){this._erreurs={...this._erreurs,[e]:Z(t,[]).global??``},this.requestUpdate()}}_basculerFamille(e){let t=mi(e);this._envoyer(t,`reglages/modifier`,{[t]:!hi(this.ctx,e)})}_basculerParent(e,t){let n=new Set(e.notifications_coupees??[]);n.has(t)?n.delete(t):n.add(t),this._envoyer(e.id,`membre/modifier`,{membre_id:e.id,notifications_coupees:rt.filter(e=>n.has(e))})}async _tester(e){let t=A.parametres.notifications;if(this._tests[e.id]?.envoi)return;this._tests={...this._tests,[e.id]:{envoi:!0,message:null,erreur:!1}};let n;try{let r=await this.tester(e.id);n=r.erreurs.length?{envoi:!1,message:t.testErreur(r.erreurs.map(e=>`${e.service} (${e.message})`).join(`, `)),erreur:!0}:{envoi:!1,message:t.testEnvoye(r.envoyees.length),erreur:!1}}catch(e){n={envoi:!1,message:Z(e,[]).global,erreur:!0}}this._tests={...this._tests,[e.id]:n}}_famille(){let e=A.parametres.notifications;return rt.map(t=>{let n=hi(this.ctx,t),{libelle:r,aide:i}=e.types[t],a=this._erreurs[mi(t)];return w`<div class="ligne-option" data-notifier=${t}>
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
        ${a?w`<span class="erreur-champ">${a}</span>`:E}
      </div>`})}_telephones(e){let t=A.parametres.notifications;if(this.erreurDestinataires)return w`<span class="aide">${t.erreurLecture}</span>`;if(this.destinataires===null)return w`<span class="aide">${t.chargement}</span>`;let n=this.destinataires.find(t=>t.membre_id===e.id)?.cibles??[];return n.length?w`<span class="aide telephones" title=${n.map(e=>e.lien?e.service:`${e.service} (${t.sansLien})`).join(`
`)}>${t.telephones(n.length)}</span>`:w`<span class="aide aucun-telephone">${t.aucunTelephone}</span>`}_parent(e){let t=A.parametres.notifications,n=new Set(e.notifications_coupees??[]),r=this.destinataires?.find(t=>t.membre_id===e.id)?.cibles??[],i=this._tests[e.id],a=this._erreurs[e.id];return w`<div class="ligne-notif-parent" data-parent=${e.id}>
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
        ${rt.map(r=>{let i=hi(this.ctx,r),a=t.types[r].court;return w`<button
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
            ${i?E:w`<span class="aide">${t.coupeFamille}</span>`}
          </button>`})}
      </div>
      ${i?.message?w`<span class=${i.erreur?`erreur-champ resultat-test`:`aide resultat-test`} role="status"
            >${i.message}</span
          >`:E}
      ${a?w`<span class="erreur-champ">${a}</span>`:E}
    </div>`}render(){let e=A.parametres.notifications,t=[...this.ctx.etat.membres.values()].filter(e=>e.role===`parent`&&!e.archive);return w`<section class="carte-param notifications-parents" aria-labelledby="kf-param-notifications">
      <div class="tete-param">
        <h2 id="kf-param-notifications">${e.titre}</h2>
        <span class="espace"></span>
        <span class="mention">${e.companion}</span>
      </div>
      <span class="etiquette-champ">${e.famille}</span>
      ${this._famille()}
      <span class="etiquette-champ">${e.parents}</span>
      ${t.length?t.map(e=>this._parent(e)):w`<span class="aide">${e.aucunParent}</span>`}
    </section>`}});var gi={limite_en_cours:[1,20],archiver_fait_apres_jours:[1,365]};L(`kf-param-options`,class extends R{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},erreurComptes:{type:Boolean},_ecranDemande:{state:!0},_erreurEcrans:{state:!0},_erreurs:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();lireComptes=()=>Promise.resolve(this.utilisateurs);constructor(){super(),this.utilisateurs=null,this.erreurComptes=!1,this._ecranDemande=null,this._erreurEcrans=null,this._erreurs={},this._envoi=!1}demanderEcran(e,t){this._ecranDemande={id:e,ajout:t}}async _reglage(e,t){this._erreurs={...this._erreurs,[t]:void 0};try{await this.appel(`reglages/modifier`,e)}catch(e){this._erreurs={...this._erreurs,[t]:Z(e,[]).global??``},this.requestUpdate()}}_nombre(e,t){let n=t.target,r=Number(n.value),[i,a]=gi[e],o=this.ctx.etat.reglages[e];!Number.isInteger(r)||r<i||r>a?(this._erreurs={...this._erreurs,[e]:A.parametres.options.borne(i,a)},n.value=String(o)):r!==o&&this._reglage({[e]:r},e)}async _confirmerEcran(){let e=this._ecranDemande;if(e&&!this._envoi){this._envoi=!0,this._erreurEcrans=null;try{let t=await this.lireComptes();if(!t){this._erreurEcrans=A.parametres.erreurComptes;return}let n=t.filter(e=>e.ecran).map(e=>e.id);if(n.includes(e.id)===e.ajout){this._ecranDemande=null;return}let r=e.ajout?[...n,e.id]:n.filter(t=>t!==e.id);await this.appel(`ecrans/modifier`,{ecrans_partages:r}),this._ecranDemande=null}catch(e){this._erreurEcrans=Z(e,[]).global}finally{this._envoi=!1}}}_texteRetrait(e,t){let n=A.parametres.options;if(e?.membre_id){let r=this.ctx.etat.membres.get(e.membre_id)?.prenom??e.membre_id;return{texte:n.confirmerRetraitLie(t,r),danger:!0}}return e?.admin?{texte:n.confirmerRetraitAdmin(t),danger:!0}:{texte:n.confirmerRetrait(t),danger:!1}}_interrupteur(e,t,n,r=E){let i=this.ctx.etat.reglages[e];return w`<div class="ligne-option" data-reglage=${e}>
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
      ${this._erreurs[e]?w`<span class="erreur-champ">${this._erreurs[e]}</span>`:E}
    </div>`}_champNombre(e,t,n,r){let[i,a]=gi[e];return w`<span class="ligne-nombre"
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
      >${this._erreurs[e]?w`<span class="erreur-champ">${this._erreurs[e]}</span>`:E}`}_ecrans(){let e=A.parametres.options,t=(this.utilisateurs??[]).filter(e=>e.eligible_ecran||e.ecran),n=this._ecranDemande,r=n?this.utilisateurs?.find(e=>e.id===n.id):void 0,i=n?r?.nom??n.id:``,a=this._texteRetrait(r,i),o=this.erreurComptes&&this._erreurEcrans===A.parametres.erreurComptes?null:this._erreurEcrans;return w`<section class="carte-param ecrans" aria-labelledby="kf-param-ecrans">
      <div class="tete-param"><h2 id="kf-param-ecrans">${e.ecrans}</h2></div>
      ${this.erreurComptes?w`<div class="bandeau erreur" role="alert">${A.parametres.erreurComptes}</div>`:E}
      ${o?w`<div class="bandeau erreur" role="alert">${o}</div>`:E}
      <span id="kf-lbl-ecrans" class="etiquette-champ">${e.comptesDeclares}</span>
      <div class="liste-ecrans" role="group" aria-labelledby="kf-lbl-ecrans">
        ${this.utilisateurs===null&&!this.erreurComptes?w`<span class="aide">${A.parametres.chargement}</span>`:t.length?t.map(t=>{let n=t.ecran&&!t.eligible_ecran;return w`<button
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
                </button>`}):w`<span class="aide">${e.aucunCompte}</span>`}
      </div>
      ${n?w`<kf-confirmation-inline
            .texte=${n.ajout?e.confirmerAjout(i):a.texte}
            .libelle=${e.confirmer}
            .danger=${!n.ajout&&a.danger}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._confirmerEcran()}
            .surAnnuler=${()=>this._ecranDemande=null}
          ></kf-confirmation-inline>`:E}
      <dl class="explication-ecran">
        <dt>${e.droits}</dt>
        <dd>${e.droitsTexte}</dd>
        <dt>${e.quiAgit}</dt>
        <dd>${e.quiAgitTexte}</dd>
      </dl>
      <p class="aide">${e.rappel}</p>
    </section>`}render(){let e=A.parametres.options,t=this.ctx.etat.reglages;return w`${this._ecrans()}
      <section class="carte-param options" aria-labelledby="kf-param-options">
        <div class="tete-param"><h2 id="kf-param-options">${e.titre}</h2></div>
        ${this._interrupteur(`enfants_creent_directement`,e.enfantsCreent,e.enfantsCreentAide)}
        ${this._interrupteur(`archiver_fait`,e.faitsVisibles,t.archiver_fait?e.faitsVisiblesAide:e.faitsTousVisibles,this._champNombre(`archiver_fait_apres_jours`,e.faitsVisibles,e.jours,t.archiver_fait))}
        ${this._interrupteur(`limite_en_cours_active`,e.limite,e.limiteAide,this._champNombre(`limite_en_cours`,e.limite,e.parEnfant,t.limite_en_cours_active))}
      </section>`}});var _i=[`obligatoire`,`coup_de_main`],vi=[`nom`,`icone`,`couleur`,`nature_par_defaut`,`archive`];L(`kf-param-projets`,class extends R{static properties={ctx:{attribute:!1},etats:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_envoi:{state:!0},_icones:{state:!0},_refusSuppression:{state:!0},_erreurLigne:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this.etats=null,this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._envoi=!1,this._icones=!1,this._refusSuppression=!1,this._erreurLigne=null}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._icones=!1,this._refusSuppression=!1,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.projets.get(e);this._edition=e,this._form=t?{nom:t.nom,icone:t.icone,couleur:t.couleur,nature_par_defaut:t.nature_par_defaut}:{nom:``,icone:`mdi:folder`,couleur:li[this.ctx.etat.projets.size%li.length],nature_par_defaut:`coup_de_main`}}async _executer(e){this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){let t=Z(e,vi);return this._erreurs=t.champs,this._global=t.global,!1}finally{this._envoi=!1}}async _natureLigne(e,t){if(e.nature_par_defaut!==t){this._erreurLigne=null;try{await this.appel(`projet/modifier`,{projet_id:e.id,nature_par_defaut:t})}catch(e){this._erreurLigne=Z(e,[]).global}}}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;let r=t.nom.trim();if(!r){this._erreurs={nom:A.parametres.nomVide};return}let i;if(n===`nouveau`)i=await this._executer(()=>this.appel(`projet/creer`,{...t,nom:r}));else{let e=this.ctx.etat.projets.get(n);if(!e)return;let a=ui(e,{...t,nom:r});if(!Object.keys(a).length){this.ouvrir(null);return}i=await this._executer(()=>this.appel(`projet/modifier`,{projet_id:n,...a}))}i&&this.ouvrir(null)}async _archiver(e){await this._executer(()=>this.appel(`projet/modifier`,{projet_id:e.id,archive:!e.archive})),this._refusSuppression=!1}async _supprimer(){let e=this._edition;e&&(this._confirmation=!1,await this._executer(()=>this.appel(`projet/supprimer`,{projet_id:e}))?this.ouvrir(null):this._refusSuppression=!0)}_natures(e){return w`<div class="segment-fiche petit" role="radiogroup" aria-label=${A.parametres.projets.natureLibelle(e.nom)}>
      ${_i.map(t=>w`<button
          type="button"
          role="radio"
          data-valeur=${t}
          aria-checked=${e.nature_par_defaut===t?`true`:`false`}
          ?disabled=${!this.ctx.actif}
          @click=${()=>void this._natureLigne(e,t)}
        >
          ${t===`coup_de_main`?A.natures.coupDeMainEtoile:A.natures.obligatoire}
        </button>`)}
    </div>`}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return E;let n=A.parametres.projets,r=t===`nouveau`?null:this.ctx.etat.projets.get(t)??null;return w`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?w`<div class="bandeau erreur" role="alert">
            ${this._global}
            ${this._refusSuppression&&r&&!r.archive?w`<button type="button" class="bouton petit" @click=${()=>void this._archiver(r)}>${n.archiverPlutot}</button>`:E}
          </div>`:E}
      <div class="champ-fiche">
        <label for="kf-projet-nom">${n.nom}</label>
        <input
          id="kf-projet-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom?`true`:`false`}
          .value=${X(e.nom)}
          @input=${e=>this._form={...this._form,nom:e.target.value}}
        />
        ${Q(`kf-projet-nom-erreur`,this._erreurs.nom)}
      </div>
      <div class="champ-fiche">
        <span class="etiquette-champ">${n.icone}</span>
        <div class="ligne-icone">
          <span class="icone-projet-param" style=${z({color:G(e.couleur)})}
            ><kf-icone .icone=${e.icone}></kf-icone></span
          ><code class="mono">${e.icone}</code>
          <button type="button" class="bouton petit" aria-expanded=${this._icones?`true`:`false`} @click=${()=>this._icones=!this._icones}>
            ${A.fiche.chercherIcone}
          </button>
        </div>
        ${this._icones?w`<kf-recherche-icone
              .valeur=${e.icone}
              .surChoisir=${e=>{this._form={...this._form,icone:e},this._icones=!1}}
            ></kf-recherche-icone>`:E}
        ${Q(`kf-projet-icone-erreur`,this._erreurs.icone)}
      </div>
      ${fi(`kf-projet-couleur`,e.couleur,e=>this._form={...this._form,couleur:e},this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-projet-lbl-nature" class="etiquette-champ">${n.natureParDefaut}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-projet-lbl-nature">
          ${_i.map(t=>w`<button
              type="button"
              role="radio"
              data-valeur=${t}
              aria-checked=${e.nature_par_defaut===t?`true`:`false`}
              @click=${()=>this._form={...this._form,nature_par_defaut:t}}
            >
              ${t===`coup_de_main`?A.natures.coupDeMainEtoile:A.natures.obligatoire}
            </button>`)}
        </div>
      </div>
      ${this._confirmation?w`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.nom??``)}
            .libelle=${A.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:w`<div class="boutons">
            ${r?w`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._confirmation=!0}>
                    ${A.parametres.supprimer}
                  </button>
                  <button type="button" class="bouton" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>void this._archiver(r)}>
                    ${r.archive?n.desarchiver:n.archiver}
                  </button>`:E}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${A.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${A.parametres.enregistrer}</button>
          </div>`}
    </form>`}_entite(e){let t=si(this.etats,e);return t?w`<span class="entite-todo mono" title=${A.parametres.projets.entite(t)}>${t}</span>`:E}render(){let e=A.parametres.projets,{etat:t}=this.ctx;return w`<section class="carte-param" aria-labelledby="kf-param-projets">
      <div class="tete-param">
        <h2 id="kf-param-projets">${e.titre}</h2>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${()=>this.ouvrir(`nouveau`)}>${e.nouveau}</button>
      </div>
      ${this._erreurLigne?w`<div class="bandeau erreur" role="alert">${this._erreurLigne}</div>`:E}
      ${this._edition===`nouveau`?this._formulaire():E}
      ${[...t.projets.values()].map(n=>w`<div class="ligne-param ligne-projet-param" data-projet=${n.id}>
            <span class="pastille grande" style=${z({background:G(n.couleur)})}></span>
            <span class="icone-projet-param" style=${z({color:G(n.couleur)})}><kf-icone .icone=${n.icone}></kf-icone></span>
            <span class="nom-param"
              >${n.nom}<span class="detail-param">${e.ouverts(ci(t,n.id))}</span>
              ${n.archive?w`<span class="mention">${e.archive}</span>`:E}</span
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
              ${A.parametres.modifier}
            </button>
          </div>
          ${this._edition===n.id?this._formulaire():E}`)}
      <p class="aide">${e.note}</p>
    </section>`}}),L(`kf-parametres`,class extends R{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},erreurComptes:{type:Boolean},personnes:{attribute:!1},etats:{attribute:!1},destinataires:{attribute:!1},erreurDestinataires:{type:Boolean}};appel=()=>Promise.resolve();tester=()=>Promise.resolve({envoyees:[],erreurs:[]});lireComptes=()=>Promise.resolve(this.utilisateurs);surRetour=()=>void 0;ouvrir=``;constructor(){super(),this.utilisateurs=null,this.erreurComptes=!1,this.personnes=null,this.etats=null,this.destinataires=null,this.erreurDestinataires=!1}async firstUpdated(){let[e,t]=this.ouvrir.split(`:`);if(!e)return;await this.updateComplete;let n=this.querySelector(`kf-param-membres`),r=this.querySelector(`kf-param-projets`),i=this.querySelector(`kf-param-options`),a=this.querySelector(`kf-param-groupes`),o=this.querySelector(`kf-param-archives`);if(e===`membre`&&t&&n?.ouvrir(t),e===`archiver-membre`&&t&&n?.demanderArchivage(t),e===`archiver-groupe`&&t&&a?.demanderArchivage(t),e===`refus-archivage`&&t&&n?.archiverDirectement(t),e===`archives`&&o?.deplier(),e===`notifications`&&this.querySelector(`kf-param-notifications`)?.scrollIntoView?.({block:`start`}),e===`projet`&&t&&r?.ouvrir(t),e===`refus-membre`){let e=[...this.ctx.etat.membres.values()].find(e=>e.id!==this.ctx.acteur.membreId&&ri(this.ctx.etat,e.id));e&&n?.supprimerDirectement(e.id)}if(e===`confirmer-ecran`){let e=()=>{let t=this.utilisateurs?.find(e=>e.eligible_ecran&&!e.ecran);t?i?.demanderEcran(t.id,!0):setTimeout(e,100)};e()}}render(){let e=A.parametres;return w`<div class="parametres">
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
        <kf-param-archives .ctx=${this.ctx} .appel=${this.appel}></kf-param-archives>
      </div>
    </div>`}}),L(`kf-qui-es-tu`,class extends R{static properties={etat:{attribute:!1}};surChoisir=()=>void 0;render(){let e=[...this.etat.membres.values()].filter(e=>e.role===`enfant`&&!e.archive);return e.length===0?w`<div class="bandeau alerte" role="status">${A.ecran.aucunEnfant}</div>`:w`<section class="qui-es-tu" aria-labelledby="kf-titre-qui">
      <h1 id="kf-titre-qui">${A.ecran.quiEsTu}</h1>
      <div class="enfants">
        ${e.map(e=>w`<button type="button" class="bouton-enfant" data-membre=${e.id} @click=${()=>this.surChoisir(e.id)}>
            <kf-avatar .membre=${e} .taille=${128}></kf-avatar>
            <span class="prenom">${e.prenom}</span>
            <span class="taches">${A.ecran.taches(Pn(this.etat,e.id))}</span>
          </button>`)}
      </div>
      <span class="note-ecran">${A.ecran.note}</span>
    </section>`}}),L(`kf-vue-projet`,class extends R{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.visibles=[],this.tickets=[]}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=Y(e),n=this.vue.projets?.[0]??null,r=n?e.projets.get(n):void 0;if(!r)return w`<p class="message-central">${A.projet.aucun}</p>`;let i=Fn(this.tickets),a=i.total?Math.round(i.faits/i.total*100):0,o=G(r.couleur),s=this.vue.regroupement===`personne`?kn(this.tickets,e,{membres:wn(this.vue,e),garderVides:!1,complets:!0}):null;return w`<div class="onglets-projets" role="tablist" aria-label=${A.projet.onglets}>
        ${t.map(e=>w`<button
            type="button"
            role="tab"
            aria-selected=${e.id===n?`true`:`false`}
            @click=${()=>this._changer({projets:[e.id]})}
          >
            <span class="pastille" style=${z({background:G(e.couleur)})}></span>${e.nom}
            <span class="nombre-ouverts">${In(this.visibles,e.id)}</span>
          </button>`)}
      </div>
      <div class="entete-projet">
        <span class="icone-projet" style=${z({background:o})}
          ><kf-icone .icone=${r.icone} .repli=${[...r.nom][0]??``}></kf-icone
        ></span>
        <div>
          <h2>${r.nom}${r.archive?w` <span class="mention">${A.carte.archive}</span>`:E}</h2>
          <span class="mention">${A.projet.resume(i.total,i.idees)}</span>
        </div>
        <div class="avancement">
          <span class="mention">${A.projet.avancement} · ${A.projet.faits(i.faits,i.total)}</span>
          <span
            class="barre"
            role="progressbar"
            aria-label=${A.projet.avancement}
            aria-valuemin="0"
            aria-valuemax=${i.total}
            aria-valuenow=${i.faits}
            ><span style=${z({width:`${a}%`})}></span
          ></span>
        </div>
        <span class="espace"></span>
        <span class="etiquette-filtre">${A.filtres.couloirs}</span>
        <div class="segment">
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`false`:`true`}
            @click=${()=>this._changer({regroupement:`aucun`})}
          >
            ${A.filtres.aucun}
          </button>
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`true`:`false`}
            @click=${()=>this._changer({regroupement:`personne`})}
          >
            ${A.filtres.parPersonne}
          </button>
        </div>
      </div>
      <kf-tableau .ctx=${this.ctx} .tickets=${this.tickets} .couloirs=${s}></kf-tableau>`}});var yi=class{envoyer;notifier;changement;_surcouches=/* @__PURE__ */ new Map;_enEnvoi=/* @__PURE__ */ new Set;constructor(e,t,n){this.envoyer=e,this.notifier=t,this.changement=n}get surcouches(){return this._surcouches}get enEnvoi(){return this._enEnvoi}async deplacer(e){let t=e.ticket.id;return!this._enEnvoi.has(t)&&(this._surcouches.set(t,{statut:e.statut,ordre:e.ordre??2**53-1}),this._executer(t,()=>this.envoyer(e),!0))}action(e,t){return this._enEnvoi.has(e)?Promise.resolve(!1):this._executer(e,t,!1)}annulerSurcouches(){this._surcouches.size!==0&&(this._surcouches.clear(),this.changement())}async _executer(e,t,n){this._enEnvoi.add(e),this.changement();let r=!1,i=null;try{await t(),r=!0}catch(e){i=e}return this._surcouches.delete(e),this._enEnvoi.delete(e),this.changement(),r||this.notifier(Be(i,n)),r}};function bi(e,t){if(t.size===0)return e;let n=new Map(e);for(let[e,r]of t){let t=n.get(e);t&&n.set(e,{...t,statut:r.statut,ordre:r.ordre})}return n}var xi=12e4,Si=class{surRetour;horloge;delai;_enfant=null;_minuterie=null;constructor(e,t=Fe,n=xi){this.surRetour=e,this.horloge=t,this.delai=n}get enfantChoisi(){return this._enfant}choisir(e){this._enfant=e,this.activite()}oublier(){this._arreterMinuterie(),this._enfant!==null&&(this._enfant=null,this.surRetour())}activite(){this._enfant!==null&&(this._arreterMinuterie(),this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this.oublier()},this.delai))}verifier(e){if(this._enfant===null)return;let t=e.membres.get(this._enfant);(!t||t.role!==`enfant`||t.archive)&&this.oublier()}arreter(){this._arreterMinuterie()}_arreterMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}};function Ci(e,t){if(e.length===0)return;let n=Math.max(0,Math.min(t,e.length));return n===0?e[0]-1:n===e.length?e[e.length-1]+1:(e[n-1]+e[n])/2}var wi=(e,t,n)=>t>=e.left&&t<=e.right&&n>=e.top&&n<=e.bottom;function Ti(e,t){if(e.onglet)return e.cartes.length;let n=e.cartes.findIndex(e=>t<(e.rect.top+e.rect.bottom)/2);return n===-1?e.cartes.length:n}function Ei(e,t,n,r){let i=[...e].sort((e,t)=>Number(!!t.onglet)-Number(!!e.onglet)).find(e=>wi(e.rect,t,n));return!i||!i.autorisee||!i.onglet&&i.couloir!==r?null:{zone:i,index:Ti(i,n)}}var $={nom:`repos`},Di=(e,t,n,r)=>Math.hypot(n-e,r-t);function Oi(e,t){switch(e.nom){case`repos`:return t.type===`bas`?t.pointeur===`doigt`?{etat:{nom:`arme_doigt`,x0:t.x,y0:t.y},effet:`armer_minuterie`}:{etat:{nom:`arme_souris`,x0:t.x,y0:t.y},effet:`aucun`}:{etat:e,effet:`aucun`};case`arme_souris`:return t.type===`deplace`?Di(e.x0,e.y0,t.x,t.y)>4?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`demarrer`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:$,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`};case`arme_doigt`:return t.type===`minuterie`?{etat:{nom:`glisse`,x:e.x0,y:e.y0},effet:`demarrer`}:t.type===`deplace`?Di(e.x0,e.y0,t.x,t.y)>8?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:$,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`};case`glisse`:return t.type===`deplace`?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`suivre`}:t.type===`haut`?{etat:$,effet:`deposer`}:t.type===`echap`||t.type===`annule`?{etat:$,effet:`retour`}:{etat:e,effet:`aucun`}}}var ki=12,Ai=e=>({left:e.left,top:e.top,right:e.right,bottom:e.bottom}),ji=class{hote;options;_etat=$;_ticket=null;_couloir=``;_carte=null;_pointeurId=null;_minuterie=null;_zones=[];_fantome=null;_decalage={x:0,y:0};_dernier={x:0,y:0};_defilement=null;_animation=null;_clicIgnore=null;_ticketClicIgnore=null;constructor(e,t){this.hote=e,this.options=t,e.addController(this)}get ticketGlisse(){return this._etat.nom===`glisse`?this._ticket:null}hostConnected(){this.hote.addEventListener(`pointerdown`,this._surBas),this.hote.addEventListener(`touchmove`,this._surToucher,{passive:!1})}hostDisconnected(){this.hote.removeEventListener(`pointerdown`,this._surBas),this.hote.removeEventListener(`touchmove`,this._surToucher),this.annuler(),this._finIgnorerClic()}annuler(){this._etat.nom!==`repos`&&this._appliquer({type:`annule`})}_surBas=e=>{if(this._etat.nom!==`repos`||e.pointerType===`mouse`&&e.button!==0)return;let t=e.composedPath(),n=null;for(let e of t)if(e instanceof HTMLElement){if(e.matches(`button, a, input, select, textarea, [data-sans-glisser]`))return;if(e.dataset.carte!==void 0){n=e;break}}if(!n||!n.hasAttribute(`data-glisser`)||!n.dataset.ticket)return;this._ticket=n.dataset.ticket,this._couloir=n.dataset.couloir??``,this._carte=n,this._pointeurId=e.pointerId;let r=e.pointerType===`touch`?`doigt`:e.pointerType===`pen`?`stylet`:`souris`;this._dernier={x:e.clientX,y:e.clientY},this._ecouter(!0),this._appliquer({type:`bas`,x:e.clientX,y:e.clientY,pointeur:r})};_surDeplace=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`deplace`,x:e.clientX,y:e.clientY}))};_surHaut=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`haut`,x:e.clientX,y:e.clientY}))};_surAnnule=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&this._appliquer({type:`annule`})};_surTouche=e=>{e.key===`Escape`&&this._appliquer({type:`echap`})};_surToucher=e=>{this._etat.nom===`glisse`&&e.cancelable&&e.preventDefault()};_avalerClic=e=>{let t=this._ticketClicIgnore;e.composedPath().some(e=>e instanceof HTMLElement&&e.dataset.carte!==void 0&&e.dataset.ticket===t)&&(e.stopPropagation(),e.preventDefault(),this._finIgnorerClic())};_ignorerProchainClic(e){this._finIgnorerClic(),this._ticketClicIgnore=e,window.addEventListener(`click`,this._avalerClic,{capture:!0}),this._clicIgnore=setTimeout(()=>this._finIgnorerClic(),400)}_finIgnorerClic(){window.removeEventListener(`click`,this._avalerClic,{capture:!0}),this._ticketClicIgnore=null,this._clicIgnore!==null&&(clearTimeout(this._clicIgnore),this._clicIgnore=null)}_surMenu=e=>{this._etat.nom!==`repos`&&e.preventDefault()};_ecouter(e){let t=e?`addEventListener`:`removeEventListener`;window[t](`pointermove`,this._surDeplace),window[t](`pointerup`,this._surHaut),window[t](`pointercancel`,this._surAnnule),window[t](`keydown`,this._surTouche),window[t](`contextmenu`,this._surMenu)}_appliquer(e){let{etat:t,effet:n}=Oi(this._etat,e);this._etat=t;let r=this._ticket;switch(n){case`armer_minuterie`:this._minuterie=setTimeout(()=>{this._minuterie=null,this._appliquer({type:`minuterie`})},300);break;case`demarrer`:this._demarrer();break;case`suivre`:this._suivre();break;case`clic`:this._terminer(),r&&this.options.surClic(r);break;case`deposer`:{let e=Ei(this._zones,this._dernier.x,this._dernier.y,this._couloir);this._terminer(),r&&this.options.surDepot(r,e);break}case`retour`:case`abandon`:this._terminer()}}_relever(){let e=this.options.racine(),t=this._ticket;this._zones=!e||!t?[]:[...e.querySelectorAll(`[data-zone]`)].map(e=>{let n={statut:e.dataset.statut,couloir:e.dataset.couloir??``,onglet:e.hasAttribute(`data-onglet`)};return{id:e.dataset.zone??``,...n,autorisee:this.options.autorisee(t,n),rect:Ai(e.getBoundingClientRect()),cartes:[...e.querySelectorAll(`[data-carte]`)].filter(e=>e.dataset.ticket!==t).map(e=>({id:e.dataset.ticket??``,rect:Ai(e.getBoundingClientRect())}))}})}_demarrer(){let e=this._carte;if(!e||!this._ticket)return;this._relever();let t=e.getBoundingClientRect();this._decalage={x:this._dernier.x-t.left,y:this._dernier.y-t.top};try{this._pointeurId!==null&&e.setPointerCapture(this._pointeurId)}catch{}let n=e.cloneNode(!0);if(n.removeAttribute(`data-carte`),n.removeAttribute(`data-glisser`),n.removeAttribute(`tabindex`),n.removeAttribute(`id`),n.classList.add(`fantome`),n.setAttribute(`aria-hidden`,`true`),Object.assign(n.style,{position:`fixed`,left:`0px`,top:`0px`,width:`${t.width}px`,pointerEvents:`none`,zIndex:`1000`}),(this.options.racine()?.querySelector(`[data-fantome]`)??null??e.parentElement)?.appendChild(n),this._fantome=n,this._placerFantome(),typeof navigator<`u`&&typeof navigator.vibrate==`function`)try{navigator.vibrate(15)}catch{}this.options.surDebut(this._ticket,this._couloir,this._zones.filter(e=>!e.autorisee||!e.onglet&&e.couloir!==this._couloir).map(e=>e.id)),this._suivre()}_placerFantome(){if(!this._fantome)return;let e=this._dernier.x-this._decalage.x,t=this._dernier.y-this._decalage.y;this._fantome.style.transform=`translate(${e}px, ${t}px) rotate(1.5deg)`}_suivre(){this._placerFantome();let e=Ei(this._zones,this._dernier.x,this._dernier.y,this._couloir);this.options.surSurvol(e?{zoneId:e.zone.id,index:e.index}:null),this._preparerDefilement()}_preparerDefilement(){let e=this.options.racine(),{x:t,y:n}=this._dernier;if(this._defilement=null,e){for(let r of e.querySelectorAll(`[data-defile]`)){let e=r.getBoundingClientRect();if(t<e.left||t>e.right||n<e.top||n>e.bottom)continue;let i=0,a=0;if(r.scrollWidth>r.clientWidth&&(t<e.left+48?i=-12:t>e.right-48&&(i=ki)),r.scrollHeight>r.clientHeight&&(n<e.top+48?a=-12:n>e.bottom-48&&(a=ki)),i||a){this._defilement={el:r,dx:i,dy:a};break}}this._defilement&&this._animation===null&&typeof requestAnimationFrame==`function`&&(this._animation=requestAnimationFrame(this._defiler))}}_defiler=()=>{this._animation=null;let e=this._defilement;e&&this._etat.nom===`glisse`&&(e.el.scrollBy(e.dx,e.dy),this._relever(),this._suivre())};_terminer(){let e=this._fantome!==null;if(this._minuterie!==null&&(clearTimeout(this._minuterie),this._minuterie=null),this._animation!==null&&typeof cancelAnimationFrame==`function`&&cancelAnimationFrame(this._animation),this._animation=null,this._defilement=null,this._ecouter(!1),this._fantome?.remove(),this._fantome=null,this._carte&&this._pointeurId!==null)try{this._carte.releasePointerCapture(this._pointeurId)}catch{}this._carte=null,this._pointeurId=null,this._zones=[],this._etat=$,e&&(this._ticket&&this._ignorerProchainClic(this._ticket),this.options.surFin()),this._ticket=null}},Mi=1,Ni=700;function Pi(e){try{return new URL(e).searchParams.get(`v`)}catch{return null}}var Fi=Pi(import.meta.url);function Ii(){try{return typeof localStorage>`u`?null:localStorage}catch{return null}}var Li=class extends k{static styles=Wt;static properties={narrow:{type:Boolean},panel:{attribute:!1},route:{attribute:!1},_etat:{state:!0},_etatClient:{state:!0},_vue:{state:!0},_bandeau:{state:!0},_courante:{state:!0},_notifications:{state:!0},_apercu:{state:!0},_attente:{state:!0},_confirmation:{state:!0},_menuVues:{state:!0},_vuesEnregistrees:{state:!0},_enfant:{state:!0},_maintenant:{state:!0},_onglet:{state:!0},_glisse:{state:!0},_largeurEtroite:{state:!0},_fiche:{state:!0},_ecran:{state:!0},_utilisateurs:{state:!0},_erreurComptes:{state:!0},_destinataires:{state:!0},_erreurDestinataires:{state:!0}};_cheminTraite=null;ouvrirIcones=!1;ouvrirParametres=``;versionModule=Fi;horloge=Fe;_hass;_connexion=null;_client=null;_stockage=null;_chargementVues=Promise.resolve();_intervalle=null;_observateurTaille=null;_numeroNotification=0;_minuteriesNotifications=/* @__PURE__ */ new Map;_ecranPartage;_deplacements;_glisser;constructor(){if(super(),Object.prototype.hasOwnProperty.call(this,`hass`)){let e=this.hass;delete this.hass,this._hass=e}this.narrow=!1,this.panel=void 0,this.route=void 0,this._etat=null,this._etatClient=`arrete`,this._vue=null,this._bandeau=null,this._courante=null,this._notifications=[],this._apercu=null,this._attente=null,this._confirmation=null,this._menuVues=!1,this._vuesEnregistrees=[],this._enfant=null,this._maintenant=/* @__PURE__ */ new Date,this._onglet=`en_cours`,this._glisse=null,this._largeurEtroite=!1,this._fiche=null,this._ecran=`tableau`,this._utilisateurs=null,this._erreurComptes=!1,this._destinataires=null,this._erreurDestinataires=!1,this._ecranPartage=new Si(()=>this._retourSelecteur(),{setTimeout:(e,t)=>this.horloge.setTimeout(e,t),clearTimeout:e=>this.horloge.clearTimeout(e)}),this._deplacements=new yi(e=>this._exigerClient().deplacer(e.ticket,e.statut,e.ordre,e.attente),e=>this.notifier(e),()=>this.requestUpdate()),this._glisser=new ji(this,{racine:()=>this.renderRoot,autorisee:(e,t)=>this._zoneAutorisee(e,t),surDebut:(e,t,n)=>{this._glisse={ticketId:e,couloir:t,zonesInterdites:new Set(n),cible:null}},surSurvol:e=>{let t=this._glisse;!t||t.cible?.zoneId===e?.zoneId&&t.cible?.index===e?.index||(this._glisse={...t,cible:e})},surDepot:(e,t)=>this._deposer(e,t),surFin:()=>{this._glisse=null},surClic:e=>this._ouvrirTicket(e)})}get hass(){return this._hass}set hass(e){this._hass=e,(e?.connection??null)!==this._connexion&&this.isConnected&&this._demarrerClient()}connectedCallback(){super.connectedCallback(),this._demarrerClient(),this._intervalle=setInterval(()=>{this._maintenant=/* @__PURE__ */ new Date},bt);for(let e of[`pointerdown`,`keydown`,`wheel`,`touchstart`])this.addEventListener(e,this._surActivite,{passive:!0,capture:!0});typeof ResizeObserver<`u`&&(this._observateurTaille=new ResizeObserver(e=>{let t=e[0]?.contentRect.width??0;t>0&&(this._largeurEtroite=t<700)}),this._observateurTaille.observe(this))}disconnectedCallback(){super.disconnectedCallback(),this._arreterClient(),this._ecranPartage.oublier(),this._ecranPartage.arreter(),this._fermerNotifications(),this._intervalle!==null&&clearInterval(this._intervalle),this._intervalle=null;for(let e of[`pointerdown`,`keydown`,`wheel`,`touchstart`])this.removeEventListener(e,this._surActivite,{capture:!0});this._observateurTaille?.disconnect(),this._observateurTaille=null}_surActivite=()=>{this._ecranPartage.activite()};_exigerClient(){if(!this._client)throw{code:3,message:A.erreurs.connexionPerdue};return this._client}_arreterClient(){this._connexion?.removeEventListener(`ready`,this._surPret),this._client?.arreter(),this._client=null,this._connexion=null}_demarrerClient(){let e=this._hass?.connection??null;if(e===this._connexion&&this._client||(this._arreterClient(),!e))return;this._connexion=e;let t={surEtat:e=>this._surEtatClient(e),surInstantane:e=>this._surInstantane(e),surChangements:e=>this._surChangements(e),surMoi:e=>this._surMoi(e),surTicket:e=>this._majEtat(sn(this._exigerEtat(),e))};this._client=new He(e,t,this.horloge),this._client.auNomDe=this._enfant,this._client.demarrer(),this._stockage=new Br(e,Ii(),this.horloge),e.addEventListener(`ready`,this._surPret),this._chargerVues()}_surPret=()=>{this._chargerVues()};_chargerVues(){let e=this._stockage;e&&(this._chargementVues=this._chargementVues.then(async()=>{let t=await e.charger();this._stockage===e&&t&&(this._vuesEnregistrees=t)}))}async _vuesPretes(){return await this._chargementVues,this._stockage&&!this._stockage.charge&&(this._chargerVues(),await this._chargementVues),this._stockage?.charge??!1}_exigerEtat(){if(!this._etat)throw Error(`état absent`);return this._etat}_surEtatClient(e){this._etatClient=e,(e===`deconnecte`||e===`indisponible`||e===`session_expiree`)&&(this._deplacements.annulerSurcouches(),this._glisser.annuler(),this._attente=null,this._confirmation=null)}_surInstantane(e){let t=this._etat===null,n=on(e);if(t||this._vue===null){let e=bn(n.moi,n);this._vue=e.vue,this._bandeau=e.bandeau}this._majEtat(n)}_surChangements(e){this._etat&&(this._majEtat(dn(this._etat,e)),this._ecran===`parametres`&&e.some(e=>e.collection===`ecrans`||e.collection===`membre`)&&this._chargerUtilisateurs(),this._ecran===`parametres`&&e.some(e=>e.collection===`membre`)&&this._chargerDestinataires())}_surMoi(e){this._etat&&this._majEtat(fn(this._etat,e))}_majEtat(e){let t=this._etat;this._etat=e,t&&(t.moi.profil!==e.moi.profil||t.moi.membre_id!==e.moi.membre_id)&&(this._bandeau=bn(e.moi,e).bandeau),e.moi.profil===`ecran`?this._ecranPartage.verifier(e):this._enfant&&this._ecranPartage.oublier();let n=this._glisse;if(n&&t){let r=t.tickets.get(n.ticketId),i=e.tickets.get(n.ticketId);(!i||r&&i.version!==r.version)&&(this._glisser.annuler(),this._glisse=null,this.notifier({titre:A.erreurs.conflitVersion,texte:A.erreurs.glissementAnnule}))}this._apercu&&!e.tickets.has(this._apercu)&&(this._apercu=null,this.notifier({titre:A.erreurs.introuvable,texte:A.apercu.disparu})),this._attente&&!e.tickets.has(this._attente.ticket.id)&&(this._attente=null),this._ecran===`parametres`&&!yt(e.moi)&&(this._ecran=`tableau`,this.notifier({titre:A.erreurs.refusee,texte:A.parametres.refuses})),this._confirmation&&!e.tickets.has(this._confirmation.id)&&(this._confirmation=null),this._fiche&&!this._fichePermise(this._fiche,e)&&(this._fiche=null,this.notifier({titre:A.erreurs.refusee,texte:A.fiche.droitsChanges}))}_fichePermise(e,t){let n=this._acteur(t);return e.mode===`edition`?gt(n):_t(n)===(e.simplifie?`simplifie`:`complet`)}notifier(e){let t=++this._numeroNotification;this._notifications=[...this._notifications,{id:t,...e}],this._minuteriesNotifications.set(t,this.horloge.setTimeout(()=>this._fermerNotification(t),et))}_fermerNotification(e){let t=this._minuteriesNotifications.get(e);t!==void 0&&this.horloge.clearTimeout(t),this._minuteriesNotifications.delete(e),this._notifications=this._notifications.filter(t=>t.id!==e)}_fermerNotifications(){for(let e of this._minuteriesNotifications.values())this.horloge.clearTimeout(e);this._minuteriesNotifications.clear(),this._notifications.length&&(this._notifications=[])}_choisirEnfant(e){this._ecranPartage.choisir(e),this._enfant=e,this._client&&(this._client.auNomDe=e);let t=this._etat;this._vue=_n(t?yn(t)?.id??null:null),this._courante=null}_retourSelecteur(){this._enfant=null,this._client&&(this._client.auNomDe=null),this._glisser.annuler(),this._glisse=null,this._apercu=null,this._attente=null,this._confirmation=null,this._menuVues=!1,this._fiche=null,this._fermerNotifications()}_etroit(){return this.narrow||this._largeurEtroite}_acteur(e){return it(e.moi,this._enfant)}_actif(e,t){return this._etatClient===`abonne`&&e.protocole===1&&!at(t)}_contexte(e){let t=this._acteur(e);return{etat:{...e,tickets:bi(e.tickets,this._deplacements.surcouches)},acteur:t,actif:this._actif(e,t),maintenant:this._maintenant,enEnvoi:this._deplacements.enEnvoi,glisse:this._glisse,etroit:this._etroit(),action:e=>this._agir(e)}}_ticketServeur(e){return this._etat?.tickets.get(e)}_ouvrirTicket(e){let t=this._etat;t&&t.tickets.has(e)&&(gt(this._acteur(t))?this._fiche={mode:`edition`,ticketId:e}:this._apercu=e)}_ouvrirCreation(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(!vt(n,t,[e]).length)return;let r=this._vue,i=r?.type===`projet`?r.projets?.[0]??null:null;this._fiche={mode:`creation`,statut:e,projet:Jn(t,i),simplifie:_t(n)===`simplifie`}}_fermerFiche(e){this._fiche===e&&(this._fiche=null,e.mode===`edition`&&this.updateComplete.then(()=>{this.renderRoot.querySelector(`[data-carte][data-ticket="${e.ticketId}"]`)?.focus()}))}_apiFiche(){let e=()=>this._exigerClient();return{creer:t=>e().creer(t),modifier:(t,n,r)=>e().modifier(t,n,r),valider:(t,n)=>e().valider(t,n),ecarter:t=>e().ecarter(t),archiver:t=>e().archiver(t),supprimer:t=>e().supprimer(t)}}_ouvrirParametres(){this._ecran=`parametres`,this._fiche=null,this._apercu=null,this._chargerUtilisateurs(),this._chargerDestinataires()}async _chargerDestinataires(){let e=this._client;if(e)try{this._destinataires=await e.destinatairesNotifications(),this._erreurDestinataires=!1}catch{this._erreurDestinataires=!0}}async _testerNotification(e){let t=await this._exigerClient().testerNotification(e);return this._chargerDestinataires(),t}willUpdate(e){super.willUpdate(e),(e.has(`route`)||e.has(`_etat`))&&this._traiterLien()}_traiterLien(){let e=this.route,t=e?.path??``,n=/^\/ticket\/([^/?#]+)\/?$/.exec(t);if(!n){this._cheminTraite=null;return}if(t===this._cheminTraite||!this._etat)return;this._cheminTraite=t;let r=n[1];try{r=decodeURIComponent(r)}catch{}this._etat.tickets.has(r)?(this._ecran=`tableau`,this._fiche=null,this._apercu=r):this.notifier({titre:A.erreurs.introuvable,texte:A.lien.absent}),this._revenirAuPrefixe(e?.prefix)}_revenirAuPrefixe(e){let t=e||`/kanban-familial`;try{history.replaceState(history.state,``,t)}catch{}window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:!0},bubbles:!0,composed:!0}))}async _chargerUtilisateurs(){let e=this._client;if(!e)return null;try{let t=await e.lecture(`utilisateurs`);return this._utilisateurs=t?.utilisateurs??[],this._erreurComptes=!1,this._utilisateurs}catch{return this._erreurComptes=!0,null}}_agir(e){switch(e.type){case`apercu`:this._ouvrirTicket(e.ticketId);return;case`creer`:this._ouvrirCreation(e.statut);return;case`vue`:this._vue=e.vue,this._courante=null;return;case`onglet-mobile`:this._onglet=e.statut;return}let t=this._ticketServeur(e.ticketId);if(!t||!this._client)return;let n=this._client;switch(e.type){case`prendre`:this._deplacements.action(t.id,()=>n.prendre(t));return;case`rendre`:this._deplacements.action(t.id,()=>n.rendre(t));return;case`valider`:this._deplacements.action(t.id,()=>n.valider(t));return;case`ecarter`:this._confirmation=t;return;case`deplacer`:this._demanderDeplacement(t,e.statut,void 0);return}}_demanderDeplacement(e,t,n){t===`en_attente`&&e.statut!==`en_attente`?this._attente={ticket:e,statut:t,ordre:n}:this._deplacements.deplacer({ticket:e,statut:t,ordre:n})}_validerAttente(e){let t=this._attente;this._attente=null,t&&this._deplacements.deplacer({...t,attente:e})}_confirmerEcart(){let e=this._confirmation;this._confirmation=null;let t=this._client;e&&t&&this._deplacements.action(e.id,()=>t.ecarter(e))}_zoneAutorisee(e,t){let n=this._etat,r=this._ticketServeur(e);if(!n||!r)return!1;let i=this._acteur(n);return this._actif(n,i)?t.statut===r.statut?V(i,r,r.statut):V(i,r,t.statut)&&!lt(i,r,t.statut,n):!1}_deposer(e,t){let n=this._etat,r=this._ticketServeur(e);if(!t||!n||!r)return;let i=bi(n.tickets,this._deplacements.surcouches),a=t.zone.statut,o,s=t.index;if(t.zone.onglet){if(a!==r.statut){this._demanderDeplacement(r,a,void 0);return}o=this._ticketsColonneAffichee(a).filter(e=>e.id!==r.id),s=o.length}else o=t.zone.cartes.map(e=>i.get(e.id)).filter(e=>e!==void 0&&e.id!==r.id);if(a===r.statut&&o.filter(e=>pn(e,r)<0).length===s)return;let c=Ci(o.map(e=>e.ordre),s);this._demanderDeplacement(r,a,c)}_ticketsColonneAffichee(e){let t=this._etat,n=this._vue;return!t||!n?[]:Tn({...t,tickets:bi(t.tickets,this._deplacements.surcouches)},n,this._maintenant).filter(t=>t.statut===e).sort(pn)}_choisirOnglet(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(e.startsWith(`enr:`)){this._ouvrirVueEnregistree(e.slice(4));return}let r;r=e===`globale`?mn():e===`projet`?hn(Y(t)[0]?.id??null):e===`mes-taches`&&n.membreId||n.membreId&&!n.ecranPartage?gn(n.membreId):_n(yn(t)?.id??Bn(t)[0]?.id??null),this._vue=r,this._courante=null}_ouvrirVueEnregistree(e){let t=this._etat,n=this._vuesEnregistrees.find(t=>t.id===e);t&&n&&(this._vue=zr(n,t),this._vue.type===`projet`&&!this._vue.projets&&(this._vue={...this._vue,projets:Y(t)[0]?[Y(t)[0].id]:null}),this._courante=e,this._menuVues=!1)}async _sauverVues(e){let t=this._stockage,n=!1;if(await this._vuesPretes()&&t&&this._stockage===t){let r=this._vuesEnregistrees,i=e(r);this._vuesEnregistrees=i,n=await t.enregistrer(i),!n&&this._vuesEnregistrees===i&&(this._vuesEnregistrees=r)}return n?null:(this._menuVues||this.notifier({titre:A.erreurs.erreur,texte:A.vues.nonEnregistree}),A.vues.nonEnregistree)}async _enregistrerVue(e){let t=this._vue;if(!t)return null;if(!await this._vuesPretes())return A.vues.nonEnregistree;let n=Fr(e,this._vuesEnregistrees);if(n)return n;let r=Lr(e,t),i=await this._sauverVues(e=>[...e,r]);return i||(this._courante=r.id),i}_epinglerVue(e){return this._sauverVues(t=>t.map(t=>t.id===e?{...t,epinglee:!t.epinglee}:t))}async _supprimerVue(e){let t=await this._sauverVues(t=>t.filter(t=>t.id!==e));return!t&&this._courante===e&&(this._courante=null),t}_bandeaux(e,t){let n=this.panel?.config?.version;return w`${n&&this.versionModule&&n!==this.versionModule?w`<div class="bandeau alerte" role="status">
          ${A.bandeaux.nouvelleVersion}
          <button type="button" class="bouton primaire" @click=${()=>location.reload()}>
            ${A.bandeaux.recharger}
          </button>
        </div>`:E}
    ${e.protocole===1?E:w`<div class="bandeau erreur" role="status">${A.bandeaux.protocole}</div>`}
    ${t.profil===`lecteur`?w`<div class="bandeau" role="status">
          ${e.moi.membre_archive?A.bandeaux.lectureSeuleArchive:A.bandeaux.lectureSeule}
        </div>`:E}
    ${this._bandeau===`sans_membre`&&t.profil===`parent`&&!t.membreId?w`<div class="bandeau" role="status">${A.bandeaux.sansMembre}</div>`:E}`}_vueGlobale(e,t,n){let{etat:r}=e,i=t.regroupement===`projet`?Dn(n,r):t.regroupement===`personne`?kn(n,r,{membres:wn(t,r),garderVides:!1,complets:!0}):null;return w`<kf-barre-filtres
        .ctx=${e}
        .vue=${t}
        .compteur=${Ln(n.length,r.reglages)}
      ></kf-barre-filtres>
      <kf-tableau .ctx=${e} .tickets=${n} .couloirs=${i}></kf-tableau>`}_contenu(e,t){let n=xn(e.etat,e.maintenant),r=Tn(e.etat,t,e.maintenant);return e.etroit?w`<kf-mobile
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
        .onglet=${this._onglet}
      ></kf-mobile>`:t.type===`projet`?w`<kf-vue-projet .ctx=${e} .vue=${t} .visibles=${n} .tickets=${r}></kf-vue-projet>`:t.type===`personne`?w`<kf-vue-personne
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
      ></kf-vue-personne>`:this._vueGlobale(e,t,r)}_dialogues(e){let t=this._apercu?e.etat.tickets.get(this._apercu):void 0,n=this._fiche;return w`${n?w`<kf-fiche
          .ctx=${e}
          .demande=${n}
          .ticket=${n.mode===`edition`?this._etat?.tickets.get(n.ticketId):void 0}
          .simplifie=${n.mode===`creation`&&n.simplifie}
          .aujourdhui=${H(this._maintenant)}
          .ouvrirIcones=${this.ouvrirIcones}
          .api=${this._apiFiche()}
          .surFermer=${()=>this._fermerFiche(n)}
        ></kf-fiche>`:E}
    ${t?w`<kf-apercu .ctx=${e} .ticket=${t} .surFermer=${()=>this._apercu=null}></kf-apercu>`:E}
    ${this._attente?w`<kf-dialogue-attente
          .ticket=${this._attente.ticket}
          .aujourdhui=${H(this._maintenant)}
          .surValider=${e=>this._validerAttente(e)}
          .surAnnuler=${()=>this._attente=null}
        ></kf-dialogue-attente>`:E}
    ${this._confirmation?w`<kf-confirmation
          .titreTicket=${this._confirmation.titre}
          .surConfirmer=${()=>this._confirmerEcart()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation>`:E}
    ${this._menuVues?w`<kf-menu-vues
          .vues=${this._vuesEnregistrees.filter(t=>Rr(t,e.etat))}
          .surEnregistrer=${e=>this._enregistrerVue(e)}
          .surOuvrir=${e=>this._ouvrirVueEnregistree(e)}
          .surEpingler=${e=>this._epinglerVue(e)}
          .surSupprimer=${e=>this._supprimerVue(e)}
          .surFermer=${()=>this._menuVues=!1}
        ></kf-menu-vues>`:E}`}_notificationsHtml(){return w`<kf-notifications
      .notifications=${this._notifications}
      .surFermer=${e=>this._fermerNotification(e)}
    ></kf-notifications>`}render(){let e=this._etroit(),t=this._etat,n=`panneau ${e?`etroit`:``} ${this._etatClient===`abonne`?``:`hors-ligne`}`;if(!t){let t=this._etatClient===`indisponible`?A.etat.nonCharge:this._etatClient===`session_expiree`?A.etat.sessionExpiree:A.etat.chargement;return w`<div class=${n}>
        <kf-entete .etroit=${e} .etatClient=${this._etatClient}></kf-entete>
        <p class="message-central" role="status">${t}</p>
        ${this._notificationsHtml()}
      </div>`}let r=this._contexte(t),i=r.acteur,a=t.moi.profil===`ecran`,o=this._enfant?t.membres.get(this._enfant)??null:null,s=a&&![...t.membres.values()].some(e=>e.role===`enfant`&&!e.archive),c=a&&!this._enfant&&!s,l=s&&!this._enfant?mn():this._vue??mn(),u=this._ecran===`parametres`&&yt(t.moi);return w`<div class=${n}>
      <kf-entete
        .ctx=${r}
        .vue=${c||u?null:l}
        .epinglees=${this._vuesEnregistrees.filter(e=>e.epinglee&&Rr(e,t))}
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
        .creation=${c||u?``:_t(i)??``}
        .parametres=${yt(t.moi)&&!u}
        .surCreer=${()=>this._ouvrirCreation(i.profil===`parent`?`a_faire`:`idee`)}
        .surParametres=${()=>this._ouvrirParametres()}
      ></kf-entete>
      ${this._bandeaux(t,i)}
      <div class="contenu">
        ${u?w`<kf-parametres
              .ctx=${r}
              .utilisateurs=${this._utilisateurs}
              .erreurComptes=${this._erreurComptes}
              .destinataires=${this._destinataires}
              .erreurDestinataires=${this._erreurDestinataires}
              .tester=${e=>this._testerNotification(e)}
              .personnes=${$r(this._hass?.states)}
              .etats=${this._hass?.states??null}
              .appel=${(e,t)=>this._exigerClient().appel(e,t)}
              .lireComptes=${()=>this._chargerUtilisateurs()}
              .ouvrir=${this.ouvrirParametres}
              .surRetour=${()=>this._ecran=`tableau`}
            ></kf-parametres>`:c?w`<kf-qui-es-tu .etat=${t} .surChoisir=${e=>this._choisirEnfant(e)}></kf-qui-es-tu>`:w`${s?w`<div class="bandeau alerte" role="status">${A.ecran.aucunEnfant}</div>`:E}
              ${this._contenu(r,l)}`}
      </div>
      ${c||u?E:this._dialogues(r)}
      ${this._notificationsHtml()}
      <div data-fantome></div>
    </div>`}};L(`kanban-familial-panel`,Li);export{Li as KanbanFamilialPanel,Ni as LARGEUR_ETROITE_PX,Mi as PROTOCOLE,Pi as lireVersionModule};