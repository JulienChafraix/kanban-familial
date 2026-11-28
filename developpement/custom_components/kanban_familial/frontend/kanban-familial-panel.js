var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=/* @__PURE__ */ new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,h=globalThis,g=h.trustedTypes,ee=g?g.emptyScript:``,te=h.reactiveElementPolyfillSupport,_=(e,t)=>e,v={toAttribute(e,t){switch(t){case Boolean:e=e?ee:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},ne=(e,t)=>!l(e,t),re={attribute:!0,type:String,converter:v,reflect:!1,useDefault:!1,hasChanged:ne};Symbol.metadata??=Symbol(`metadata`),h.litPropertyMetadata??=/* @__PURE__ */ new WeakMap;var y=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=re){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??re}static _$Ei(){if(this.hasOwnProperty(_(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(_(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(_(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=/* @__PURE__ */ new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=/* @__PURE__ */ new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=/* @__PURE__ */ new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=/* @__PURE__ */ new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?v:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?v:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??ne)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=/* @__PURE__ */ new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=/* @__PURE__ */ new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=/* @__PURE__ */ new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};y.elementStyles=[],y.shadowRootOptions={mode:`open`},y[_(`elementProperties`)]=/* @__PURE__ */ new Map,y[_(`finalized`)]=/* @__PURE__ */ new Map,te?.({ReactiveElement:y}),(h.reactiveElementVersions??=[]).push(`2.1.2`);var ie=globalThis,ae=e=>e,b=ie.trustedTypes,oe=b?b.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,se=`$lit$`,x=`lit$${Math.random().toFixed(9).slice(2)}$`,ce=`?`+x,le=`<${ce}>`,S=document,C=()=>S.createComment(``),w=e=>e===null||typeof e!=`object`&&typeof e!=`function`,ue=Array.isArray,de=e=>ue(e)||typeof e?.[Symbol.iterator]==`function`,fe=`[ 	
\f\r]`,T=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,pe=/-->/g,me=/>/g,E=RegExp(`>|${fe}(?:([^\\s"'>=/]+)(${fe}*=${fe}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),he=/'/g,ge=/"/g,_e=/^(?:script|style|textarea|title)$/i,D=(e=>(t,...n)=>({_$litType$:e,strings:t,values:n}))(1),O=Symbol.for(`lit-noChange`),k=Symbol.for(`lit-nothing`),ve=/* @__PURE__ */ new WeakMap,A=S.createTreeWalker(S,129);function ye(e,t){if(!ue(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return oe===void 0?t:oe.createHTML(t)}var be=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=T;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===T?c[1]===`!--`?o=pe:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=E):(_e.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=E):o=me:o===E?c[0]===`>`?(o=i??T,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?E:c[3]===`"`?ge:he):o===ge||o===he?o=E:o===pe||o===me?o=T:(o=E,i=void 0);let d=o===E&&e[t+1].startsWith(`/>`)?` `:``;a+=o===T?n+le:l>=0?(r.push(s),n.slice(0,l)+se+n.slice(l)+x+d):n+x+(l===-2?t:d)}return[ye(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},xe=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=be(t,n);if(this.el=e.createElement(l,r),A.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=A.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(se)){let t=u[o++],n=i.getAttribute(e).split(x),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?Ce:r[1]===`?`?we:r[1]===`@`?Te:N}),i.removeAttribute(e)}else e.startsWith(x)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(_e.test(i.tagName)){let e=i.textContent.split(x),t=e.length-1;if(t>0){i.textContent=b?b.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],C()),A.nextNode(),c.push({type:2,index:++a});i.append(e[t],C())}}}else if(i.nodeType===8){if(i.data===ce)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(x,e+1))!==-1;)c.push({type:7,index:a}),e+=x.length-1}}a++}}static createElement(e,t){let n=S.createElement(`template`);return n.innerHTML=e,n}};function j(e,t,n=e,r){if(t===O)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=w(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=j(e,i._$AS(e,t.values),i,r)),t}var Se=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??S).importNode(t,!0);A.currentNode=r;let i=A.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new M(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new Ee(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=A.nextNode(),a++)}return A.currentNode=S,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},M=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=k,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=j(this,e,t),w(e)?e===k||e==null||e===``?(this._$AH!==k&&this._$AR(),this._$AH=k):e!==this._$AH&&e!==O&&this._(e):e._$litType$===void 0?e.nodeType===void 0?de(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==k&&w(this._$AH)?this._$AA.nextSibling.data=e:this.T(S.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=xe.createElement(ye(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new Se(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=ve.get(e.strings);return t===void 0&&ve.set(e.strings,t=new xe(e)),t}k(t){ue(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(C()),this.O(C()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=ae(e).nextSibling;ae(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},N=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=k,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(/* @__PURE__ */ new String),this.strings=n):this._$AH=k}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=j(this,e,t,0),a=!w(e)||e!==this._$AH&&e!==O,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=j(this,r[n+o],t,o),s===O&&(s=this._$AH[o]),a||=!w(s)||s!==this._$AH[o],s===k?e=k:e!==k&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===k?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},Ce=class extends N{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===k?void 0:e}},we=class extends N{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==k)}},Te=class extends N{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=j(this,e,t,0)??k)===O)return;let n=this._$AH,r=e===k&&n!==k||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==k&&(n===k||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ee=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){j(this,e)}},De={M:se,P:x,A:ce,C:1,L:be,R:Se,D:de,V:j,I:M,H:N,N:we,U:Te,B:Ce,F:Ee};(0,ie.litHtmlPolyfillSupport)?.(xe,M),(ie.litHtmlVersions??=[]).push(`3.3.3`);var Oe=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new M(t.insertBefore(C(),e),e,void 0,n??{})}return i._$AI(e),i},ke=globalThis,P=class extends y{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Oe(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return O}};P._$litElement$=!0,P.finalized=!0,ke.litElementHydrateSupport?.({LitElement:P}),(0,ke.litElementPolyfillSupport)?.({LitElement:P}),(ke.litElementVersions??=[]).push(`4.2.2`);var Ae={setTimeout:(e,t)=>setTimeout(e,t),clearTimeout:e=>clearTimeout(e)},F={titre:`Kanban familial`,colonnes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`En attente`,fait:`Fait`},colonnesCourtes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`Attente`,fait:`Fait`},indications:{idee:`à valider`},vues:{globale:`Globale`,projet:`Par projet`,personne:`Par personne`,mesTaches:`Mes tâches`,menu:`Vues`,choisir:`Vue affichée`,enregistrer:`Enregistrer la vue actuelle…`,nom:`Nom de la vue`,valider:`Enregistrer`,ouvrir:`Ouvrir`,epingler:`Épingler`,desepingler:`Désépingler`,supprimer:`Supprimer`,aucune:`Aucune vue enregistrée.`,nomVide:`Donnez un nom à la vue.`,nomLong:`40 caractères au plus.`,tropDeVues:`20 vues au plus : supprimez-en une d'abord.`,nonEnregistree:`Vue non enregistrée.`,fermer:`Fermer`},filtres:{groupe:`Filtres`,projets:`Projets`,personnes:`Personnes`,toutLeMonde:`Tout le monde`,regrouper:`Regrouper`,aucun:`Aucun`,projet:`Projet`,personne:`Personne`,rechercher:`Rechercher un ticket`,afficher:`Afficher`,tousLesProjets:`Tous les projets`,couloirs:`Couloirs`,parPersonne:`Par personne`},carte:{prioritaire:`Prioritaire`,enRetard:`En retard`,aPrendre:`à prendre`,proposeePar:e=>`Proposée par ${e}`,ideeProposee:`Idée proposée`,relance:e=>`relance le ${e}`,faitLe:e=>`fait le ${e}`,avec:e=>`avec ${e}`,plus:e=>`+${e}`,projetInconnu:`Projet inconnu`,archive:`archivé`,envoi:`Envoi…`,ouvrir:e=>`${e} : ouvrir l'aperçu`},actions:{prendre:`Je m'en occupe`,prendreEcran:`C'est moi !`,rendre:`Je le rends`,rendreEcran:`Pas moi`,valider:`Valider`,ecarter:`Écarter`,go:`Go`,goLong:`Commencer`,fini:`Fini`,finiLong:`Marquer comme fait`,deplacerVers:`Déplacer vers…`,fermer:`Fermer`,annuler:`Annuler`},confirmation:{titre:`Écarter cette idée ?`,texte:`Elle sera archivée.`},attente:{titre:e=>`Mettre en attente : ${e}`,motif:`Motif`,exemple:`Plombier le 4 déc.`,relance:`Relancer le`,valider:`Mettre en attente`,motifObligatoire:`Le motif est obligatoire.`},apercu:{titre:`Aperçu du ticket`,projet:`Projet`,statut:`Statut`,assignes:`Responsables`,groupe:`Groupe`,priorite:`Priorité`,echeance:`Échéance`,attente:`En attente`,relance:`Relance`,etiquettes:`Étiquettes`,description:`Description`,creePar:e=>`Créé par ${e}`,creeLe:e=>`Créé le ${e}`,majLe:e=>`Modifié le ${e}`,faitLe:e=>`Fait le ${e}`,priorites:{basse:`Basse`,normale:`Normale`,haute:`Haute`},groupeAPrendre:e=>`${e} · à prendre`,personne:`Personne`,disparu:`Ce ticket n'est plus sur le tableau.`},personne:{aPrendre:e=>`À prendre par le groupe ${e}`,aPrendreAide:`Le premier qui clique en devient responsable.`,aValider:`À valider`,rienAValider:`Rien à valider.`,ideeDe:e=>/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Idée d'${e}`:`Idée de ${e}`,enCours:(e,t)=>`${e} en cours sur ${t}`,resume:(e,t,n)=>`${e} en cours · ${t} à faire · ${n} en attente`,aPrendreCouloir:e=>`${e} · à prendre`,sansResponsable:`Sans responsable`},projet:{onglets:`Projet affiché`,resume:(e,t)=>`${e} ticket${e>1?`s`:``} · ${t} idée${t>1?`s`:``} à valider`,avancement:`Avancement`,faits:(e,t)=>`${e} / ${t} faits`,aucun:`Aucun projet.`},mobile:{menu:`Menu de Home Assistant`,colonnes:`Colonnes`,vide:`Rien ici pour l'instant.`},compteur:(e,t)=>`${e} ticket${e>1?`s`:``} · Fait : ${t}`,faitsRecents:e=>`${e} derniers jours`,faitsTous:`tous`,indicationFait:e=>`${e} jours`,etat:{chargement:`Chargement du tableau…`,deconnecte:`Connexion perdue · reconnexion…`,indisponible:`Kanban indisponible`,nonCharge:`Le Kanban familial n'est pas chargé dans Home Assistant.`,sessionExpiree:`Session expirée : rechargez la page.`},bandeaux:{lectureSeule:`Lecture seule : votre compte n'est lié à aucun membre.`,sansMembre:`Vous n'êtes lié à aucun membre : « Mes tâches » n'est pas disponible.`,nouvelleVersion:`Une nouvelle version du Kanban est disponible.`,recharger:`Recharger`,protocole:`Version du serveur incompatible : rechargez la page.`},ecran:{quiEsTu:`Qui es-tu ?`,note:`Écran partagé : ce que tu fais ensuite est noté à ton nom.`,taches:e=>`${e} tâche${e>1?`s`:``}`,aucunEnfant:`Aucun enfant n'est encore enregistré. Un parent peut en ajouter dans les Paramètres.`,tuEs:e=>`Tu es ${e}`,pasMoi:`Ce n'est pas moi`},erreurs:{refusee:`Action refusée`,limite:`Limite atteinte`,conflitVersion:`Ticket modifié ailleurs`,conflitVersionTexte:`Ce ticket vient d'être modifié sur un autre écran. Il a été remis à jour : recommencez si besoin.`,impossible:`Action impossible`,introuvable:`Introuvable`,indisponible:`Kanban indisponible`,connexionPerdue:`Connexion perdue`,deplacementPerdu:`Le déplacement n'a pas été enregistré.`,actionPerdue:`L'action n'a pas été enregistrée.`,erreur:`Erreur`,inattendue:`Erreur inattendue.`,glissementAnnule:`Ce ticket vient d'être modifié sur un autre écran.`,limiteMessage:e=>`Limite atteinte : ${e} ticket${e>1?`s`:``} en cours au maximum.`},notifications:{fermer:`Fermer le message`,region:`Messages`}};function je(e,t){if(e&&typeof e==`object`&&t in e)return e[t]}function Me(e){return e&&typeof e==`object`&&`error`in e?e.error:void 0}function Ne(e){if(typeof e==`number`)return e;for(let t of[e,Me(e)]){let e=je(t,`code`);if(typeof e==`string`||typeof e==`number`)return e}}function Pe(e){for(let t of[e,Me(e)]){let e=je(t,`message`);if(typeof e==`string`&&e.trim())return e}}function Fe(e,t=!0){let n=Ne(e),r=Pe(e),i=F.erreurs;switch(n){case`unauthorized`:case`invalid_format`:return{titre:i.refusee,texte:r??i.inattendue};case`limite_en_cours`:return{titre:i.limite,texte:r??i.inattendue};case`version_conflict`:return{titre:i.conflitVersion,texte:i.conflitVersionTexte};case`conflict`:return{titre:i.impossible,texte:r??i.inattendue};case`not_found`:return{titre:i.introuvable,texte:r??i.inattendue};case`not_loaded`:return{titre:i.indisponible,texte:F.etat.nonCharge};case 3:return{titre:i.connexionPerdue,texte:t?i.deplacementPerdu:i.actionPerdue};default:return{titre:i.erreur,texte:r??i.inattendue}}}var Ie=`kanban_familial`,Le=[1e3,2e3,5e3,1e4,3e4],Re=class{connexion;observateur;horloge;_etat=`arrete`;_desabonner=null;_generation=0;_essais=0;_minuterie=null;auNomDe=null;_surPret=()=>this._pret();_surDeconnecte=()=>this._deconnecte();_surErreurReconnexion=()=>this._sessionExpiree();constructor(e,t,n=Ae){this.connexion=e,this.observateur=t,this.horloge=n}get etat(){return this._etat}demarrer(){this._etat===`arrete`&&(this.connexion.addEventListener(`ready`,this._surPret),this.connexion.addEventListener(`disconnected`,this._surDeconnecte),this.connexion.addEventListener(`reconnect-error`,this._surErreurReconnexion),this._essais=0,this._abonner())}arreter(){if(this._etat===`arrete`)return;this.connexion.removeEventListener(`ready`,this._surPret),this.connexion.removeEventListener(`disconnected`,this._surDeconnecte),this.connexion.removeEventListener(`reconnect-error`,this._surErreurReconnexion),this._annulerMinuterie(),this._generation+=1;let e=this._desabonner;this._desabonner=null,e&&e().catch(()=>void 0),this._changerEtat(`arrete`)}_changerEtat(e){this._etat!==e&&(this._etat=e,this.observateur.surEtat(e))}async _abonner(){this._annulerMinuterie();let e=++this._generation;this._desabonner=null,this._etat!==`deconnecte`&&this._etat!==`indisponible`&&this._changerEtat(`connexion`);try{let t=await this.connexion.subscribeMessage(t=>{e===this._generation&&this._recevoir(t)},{type:`${Ie}/subscribe`},{resubscribe:!1});if(e!==this._generation){t().catch(()=>void 0);return}this._desabonner=t}catch(t){if(e!==this._generation)return;let n=Ne(t);if(n===3){this._changerEtat(`deconnecte`);return}n===`not_loaded`&&this._changerEtat(`indisponible`),this._planifier()}}_recevoir(e){switch(e.type){case`instantane`:{let{type:t,...n}=e;this._essais=0,this.observateur.surInstantane(n),this._changerEtat(`abonne`);break}case`changements`:this.observateur.surChangements(e.changements),e.changements.some(e=>e.collection===`membre`)&&this._relireMoi();break;case`fin`:this._generation+=1,this._desabonner?.().catch(()=>void 0),this._desabonner=null,this._changerEtat(`indisponible`),this._planifier()}}async _relireMoi(){try{let e=await this.connexion.sendMessagePromise({type:`${Ie}/tableau`});e?.moi&&this._etat!==`arrete`&&this.observateur.surMoi(e.moi)}catch{}}_planifier(){this._annulerMinuterie();let e=Le[Math.min(this._essais,Le.length-1)];this._essais+=1,this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this._abonner()},e)}_annulerMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}_pret(){this._etat!==`arrete`&&this._etat!==`session_expiree`&&(this._essais=0,this._abonner())}_deconnecte(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`deconnecte`))}_sessionExpiree(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`session_expiree`))}async commande(e,t){let n={type:`${Ie}/${e}`,...t};this.auNomDe&&(n.au_nom_de=this.auNomDe);let r=await this.connexion.sendMessagePromise(n);return r?.ticket&&this.observateur.surTicket(r.ticket),r.ticket}deplacer(e,t,n,r){let i={ticket_id:e.id,version:e.version,statut:t};return n!==void 0&&(i.ordre=n),r!==void 0&&(i.attente=r),this.commande(`ticket/deplacer`,i)}prendre(e){return this.commande(`ticket/prendre`,{ticket_id:e.id,version:e.version})}rendre(e){return this.commande(`ticket/rendre`,{ticket_id:e.id,version:e.version})}valider(e){return this.commande(`ticket/valider`,{ticket_id:e.id,version:e.version})}ecarter(e){return this.commande(`ticket/ecarter`,{ticket_id:e.id,version:e.version})}},I={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},ze=e=>(...t)=>({_$litDirective$:e,values:t}),Be=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},{I:Ve}=De,He=e=>e,Ue=e=>e.strings===void 0,We=()=>document.createComment(``),L=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new Ve(r.insertBefore(We(),i),r.insertBefore(We(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=He(e).nextSibling;He(r).insertBefore(e,i),e=t}}}return n},R=(e,t,n=e)=>(e._$AI(t,n),e),Ge={},Ke=(e,t=Ge)=>e._$AH=t,qe=e=>e._$AH,Je=e=>{e._$AR(),e._$AA.remove()},Ye=(e,t,n)=>{let r=/* @__PURE__ */ new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},z=ze(class extends Be{constructor(e){if(super(e),e.type!==I.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=qe(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=R(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=R(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=R(i[d],a[m]),L(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=R(i[f],a[p]),L(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=Ye(o,p,m),u=Ye(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=L(e,i[d]);R(t,a[p]),c[p]=t}else c[p]=R(n,a[p]),L(e,i[d],n),i[t]=null;p++}else Je(i[f]),f--}else Je(i[d]),d++;for(;p<=m;){let t=L(e,c[m+1]);R(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&Je(e)}return this.ut=o,Ke(e,c),O}});function B(e,t){customElements.get(e)||customElements.define(e,t)}var V=class extends P{createRenderRoot(){return this}},Xe=8e3;B(`kf-notifications`,class extends V{static properties={notifications:{attribute:!1}};surFermer=()=>void 0;constructor(){super(),this.notifications=[]}render(){return D`<div class="notifications" role="alert" aria-live="assertive" aria-label=${F.notifications.region}>
      ${z(this.notifications,e=>e.id,e=>D`<div class="notification">
          <span class="texte"><strong>${e.titre}</strong><span>${e.texte}</span></span>
          <button
            type="button"
            class="bouton-icone"
            aria-label=${F.notifications.fermer}
            @click=${()=>this.surFermer(e.id)}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
            </svg>
          </button>
        </div>`)}
    </div>`}});var Ze=`important`,Qe=` !`+Ze,H=ze(class extends Be{constructor(e){if(super(e),e.type!==I.ATTRIBUTE||e.name!==`style`||e.strings?.length>2)throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.")}render(e){return Object.keys(e).reduce((t,n)=>{let r=e[n];return r==null?t:t+`${n=n.includes(`-`)?n:n.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g,`-$&`).toLowerCase()}:${r};`},``)}update(e,[t]){let{style:n}=e.element;if(this.ft===void 0)return this.ft=new Set(Object.keys(t)),this.render(t);for(let e of this.ft)t[e]??(this.ft.delete(e),e.includes(`-`)?n.removeProperty(e):n[e]=null);for(let e in t){let r=t[e];if(r!=null){this.ft.add(e);let t=typeof r==`string`&&r.endsWith(Qe);e.includes(`-`)||t?n.setProperty(e,t?r.slice(0,-11):r,t?Ze:``):n[e]=r}}return O}}),U=[`idee`,`a_faire`,`en_cours`,`en_attente`,`fait`];function $e(e,t){return e.profil===`ecran`?t?{profil:`enfant`,membreId:t,ecranPartage:!0}:{profil:`ecran`,membreId:null,ecranPartage:!1}:{profil:e.profil,membreId:e.membre_id,ecranPartage:!1}}function et(e){return e.profil===`lecteur`||e.profil===`ecran`}var tt=[`a_faire`,`en_cours`,`en_attente`,`fait`];function W(e,t,n){return e.profil===`parent`?!0:e.profil!==`enfant`||!e.membreId?!1:t.assignes.includes(e.membreId)&&tt.includes(t.statut)&&tt.includes(n)}function nt(e,t){let n=0;for(let r of e.tickets.values())r.statut===`en_cours`&&r.assignes.includes(t)&&(n+=1);return n}function rt(e,t){return e.profil!==`enfant`||!e.membreId||!t.reglages.limite_en_cours_active?!1:nt(t,e.membreId)>=t.reglages.limite_en_cours}function it(e,t,n,r){return n!==`en_cours`||t.statut===`en_cours`?!1:rt(e,r)}var at=[`a_faire`,`en_cours`,`en_attente`];function ot(e,t,n){if(e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId||!t.groupe||t.assignes.length>0||!at.includes(t.statut))return!1;let r=n.groupes.get(t.groupe);return!(!r||!r.membres.includes(e.membreId)||t.statut===`en_cours`&&rt(e,n))}function st(e,t){return e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId?!1:t.groupe!==null&&t.pris_par===e.membreId&&t.assignes.length===1&&t.assignes[0]===e.membreId&&t.statut===`a_faire`}function G(e,t){return e.profil===`parent`&&t.statut===`idee`}var ct=G;function lt(e,t,n,r){return r.filter(r=>r!==t.statut&&W(e,t,r)&&!it(e,t,r,n))}var ut=3e5,dt=864e5,ft=e=>String(e).padStart(2,`0`);function pt(e){return`${e.getFullYear()}-${ft(e.getMonth()+1)}-${ft(e.getDate())}`}function mt(e){return`${ft(e.getHours())}:${ft(e.getMinutes())}`}function ht(e){let[t,n,r]=e.split(`-`).map(Number);return new Date(t,(n??1)-1,r??1)}function gt(e,t){return Math.round((ht(t).getTime()-ht(e).getTime())/dt)}function _t(e,t){if(e.statut===`fait`||!e.echeance)return!1;let n=pt(t);return e.echeance.date<n?!0:e.echeance.date>n?!1:e.echeance.heure!==null&&e.echeance.heure<mt(t)}var vt=new Intl.DateTimeFormat(`fr-FR`,{weekday:`long`}),yt=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`short`}),bt=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`long`,year:`numeric`});function xt(e){return yt.format(ht(e.slice(0,10)))}function St(e){return yt.format(new Date(e))}function Ct(e){return bt.format(new Date(e))}function wt(e,t){let n=gt(pt(t),e);return n===0?`aujourd'hui`:n===1?`demain`:n===-1?`hier`:n>1&&n<=6?vt.format(ht(e)):xt(e)}function Tt(e,t){let n=wt(e.date,t);return e.heure?`${n} à ${e.heure}`:n}function Et(e,t,n,r){if(!n||e.statut!==`fait`||!e.fait_le)return!1;let i=new Date(e.fait_le).getTime();return!Number.isNaN(i)&&t.getTime()-i>r*dt}var K={idee:`#7650c4`,a_faire:`#56636f`,en_cours:`#b56f00`,en_attente:`#c0375b`,fait:`#21804a`},Dt=/^#[0-9a-fA-F]{6}$/;function q(e){return e&&Dt.test(e)?e:`#8d99a6`}var Ot=o`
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
`;function kt(e){if(e&&!e.open){if(typeof e.showModal==`function`)try{e.showModal();return}catch{}e.setAttribute(`open`,``)}}function At(e){return e.target instanceof HTMLDialogElement}B(`kf-icone`,class extends V{static properties={icone:{type:String},repli:{type:String}};constructor(){super(),this.icone=``,this.repli=``}render(){return this.icone&&customElements.get(`ha-icon`)?D`<ha-icon .icon=${this.icone}></ha-icon>`:this.repli?D`<span aria-hidden="true">${this.repli}</span>`:k}});var jt=/^(?:https:\/\/|\/local\/|\/api\/image\/)[^\s"'<>\\()]+$/;function Mt(e){return e.trim().split(/\s+/).filter(Boolean).slice(0,2).map(e=>[...e][0]?.toUpperCase()??``).join(``)}B(`kf-avatar`,class extends V{static properties={membre:{attribute:!1},taille:{type:Number},pointille:{type:Boolean},texte:{type:String}};constructor(){super(),this.membre=null,this.taille=28,this.pointille=!1,this.texte=``}render(){let e=this.membre,t=`${this.taille}px`,n=`${Math.max(10,Math.round(this.taille*.38))}px`;if(!e)return D`<span
        class="avatar ${this.pointille?`pointille`:``}"
        style=${H({width:t,height:t,fontSize:n})}
        aria-hidden="true"
        >${this.texte}</span
      >`;let r=q(e.couleur),i=H({width:t,height:t,fontSize:n,background:`color-mix(in srgb, ${r} 22%, var(--kf-surface))`,boxShadow:`0 0 0 1.5px ${r}`,color:`var(--kf-texte)`}),a=e.avatar??``,o;return o=jt.test(a)&&!a.split(/[?#]/)[0].split(`/`).includes(`..`)?D`<img src=${a} alt="" loading="lazy" />`:a.startsWith(`mdi:`)?D`<kf-icone .icone=${a} .repli=${Mt(e.prenom)}></kf-icone>`:Mt(e.prenom),D`<span class="avatar" style=${i} title=${e.prenom} aria-hidden="true"
      >${o}</span
    >`}}),B(`kf-apercu`,class extends V{static properties={ctx:{attribute:!1},ticket:{attribute:!1}};surFermer=()=>void 0;firstUpdated(){kt(this.querySelector(`dialog`)),this.querySelector(`button.fermer`)?.focus()}_fermer=e=>{e?.preventDefault(),this.surFermer()};_actions(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket;if(!n)return k;let a=r.has(i.id),o=lt(t,i,e,U),s=t.ecranPartage,c=[];return ot(t,i,e)&&c.push(D`<button
        type="button"
        class="bouton primaire"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`prendre`,ticketId:i.id})}
      >
        ${s?F.actions.prendreEcran:F.actions.prendre}
      </button>`),st(t,i)&&c.push(D`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`rendre`,ticketId:i.id})}
      >
        ${s?F.actions.rendreEcran:F.actions.rendre}
      </button>`),G(t,i)&&c.push(D`<button
        type="button"
        class="bouton succes"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id})}
      >
        ${F.actions.valider}
      </button>`),ct(t,i)&&c.push(D`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
      >
        ${F.actions.ecarter}
      </button>`),D`${o.length?D`<div role="group" aria-label=${F.actions.deplacerVers} class="deplacer-vers">
            <span class="etiquette-filtre">${F.actions.deplacerVers}</span>
            <div class="groupe-puces">
              ${o.map(e=>D`<button
                  type="button"
                  class="puce"
                  data-statut=${e}
                  ?disabled=${a}
                  @click=${()=>this.ctx.action({type:`deplacer`,ticketId:i.id,statut:e})}
                >
                  <span class="pastille" style=${H({background:K[e]})}></span>${F.colonnes[e]}
                </button>`)}
            </div>
          </div>`:k}
      ${c.length?D`<div class="boutons" style="justify-content:flex-start">${c}</div>`:k}`}render(){let{etat:e,maintenant:t}=this.ctx,n=this.ticket,r=e.projets.get(n.projet),i=n.groupe?e.groupes.get(n.groupe):void 0,a=n.cree_par?e.membres.get(n.cree_par):void 0,o=_t(n,t);return D`<dialog
      aria-labelledby="kf-titre-apercu"
      @cancel=${this._fermer}
      @click=${e=>At(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-apercu">${n.titre}</h2>
        <dl class="champs-apercu">
          <dt>${F.apercu.projet}</dt>
          <dd>
            <span class="pastille" style=${H({background:q(r?.couleur)})}></span>
            ${r?.nom??F.carte.projetInconnu}
          </dd>
          <dt>${F.apercu.statut}</dt>
          <dd>
            <span class="pastille" style=${H({background:K[n.statut]})}></span>
            ${F.colonnes[n.statut]}
          </dd>
          <dt>${n.assignes.length||!i?F.apercu.assignes:F.apercu.groupe}</dt>
          <dd class="assignes">
            ${n.assignes.length?n.assignes.map(t=>{let n=e.membres.get(t);return D`<span class="qui" style="font-size:14px"
                    ><kf-avatar .membre=${n} .taille=${24}></kf-avatar>${n?.prenom??`?`}</span
                  >`}):n.groupe?F.apercu.groupeAPrendre(i?.nom??n.groupe):F.apercu.personne}
          </dd>
          <dt>${F.apercu.priorite}</dt>
          <dd>
            ${F.apercu.priorites[n.priorite]}
            ${n.priorite===`haute`?D`<span class="prioritaire">${F.carte.prioritaire}</span>`:k}
          </dd>
          ${n.echeance?D`<dt>${F.apercu.echeance}</dt>
                <dd class=${o?`echeance en-retard`:``}>
                  ${Tt(n.echeance,t)}
                  ${o?D`· ${F.carte.enRetard}`:k}
                </dd>`:k}
          ${n.attente?D`<dt>${F.apercu.attente}</dt>
                <dd>${n.attente.motif}</dd>
                ${n.attente.relance_le?D`<dt>${F.apercu.relance}</dt>
                      <dd>${xt(n.attente.relance_le)}</dd>`:k}`:k}
          ${n.etiquettes.length?D`<dt>${F.apercu.etiquettes}</dt>
                <dd>${n.etiquettes.map(e=>D`<span class="groupe-a-prendre">${e}</span>`)}</dd>`:k}
        </dl>
        ${n.description?D`<div>
              <span class="etiquette-filtre">${F.apercu.description}</span>
              <div class="description">${n.description}</div>
            </div>`:k}
        <div class="historique">
          ${a?n.statut===`idee`?D`${F.carte.proposeePar(a.prenom)} · `:D`${F.apercu.creePar(a.prenom)} · `:k}
          ${F.apercu.creeLe(Ct(n.cree_le))} ·
          ${F.apercu.majLe(Ct(n.maj_le))}
          ${n.statut===`fait`&&n.fait_le?D` · ${F.apercu.faitLe(Ct(n.fait_le))}`:k}
        </div>
        ${this._actions()}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${F.actions.fermer}</button>
        </div>
      </div>
    </dialog>`}});function Nt(e){return new Map(e.map(e=>[e.id,e]))}function Pt(e){return{protocole:e.protocole,moi:e.moi,reglages:e.reglages,membres:Nt(e.membres),groupes:Nt(e.groupes),projets:Nt(e.projets),tickets:Nt(e.tickets),pierresTombales:/* @__PURE__ */ new Map}}function Ft(e,t){let n=e.tickets.get(t.id);if(t.archive_le)return n&&n.version>t.version?e:It(e,t.id,t.version);if(n&&n.version>=t.version)return e;let r=e.pierresTombales.get(t.id);if(r!==void 0&&r>=t.version)return e;let i=new Map(e.tickets);return i.set(t.id,t),{...e,tickets:i}}function It(e,t,n){let r=new Map(e.tickets);r.delete(t);let i=new Map(e.pierresTombales);return i.set(t,Math.max(n,i.get(t)??0)),{...e,tickets:r,pierresTombales:i}}function Lt(e,t,n){let r=new Map(e);return n===null?r.delete(t):r.set(t,n),r}function Rt(e,t){switch(t.collection){case`ticket`:{if(t.action===`supprime`)return t.id?It(e,t.id,1/0):e;let n=t.objet;return n?t.action===`archive`?It(e,n.id,n.version):Ft(e,n):e}case`membre`:case`groupe`:case`projet`:{let n=t.id??t.objet?.id;if(!n)return e;let r=t.action===`supprime`?null:t.objet;return t.collection===`membre`?{...e,membres:Lt(e.membres,n,r)}:t.collection===`groupe`?{...e,groupes:Lt(e.groupes,n,r)}:{...e,projets:Lt(e.projets,n,r)}}case`reglages`:return t.objet?{...e,reglages:t.objet}:e;default:return e}}function zt(e,t){return t.reduce(Rt,e)}function Bt(e,t){return{...e,moi:t}}function Vt(e,t){return e.ordre===t.ordre?e.cree_le===t.cree_le?e.id<t.id?-1:+(e.id>t.id):e.cree_le<t.cree_le?-1:1:e.ordre-t.ordre}function J(e){return[...e].sort(Vt)}function Y(){return{type:`globale`,projets:null,membres:null,groupe:null,regroupement:`aucun`,recherche:``}}function Ht(e){return{type:`projet`,projets:e?[e]:null,membres:null,groupe:null,regroupement:`personne`,recherche:``}}function Ut(e){return{type:`personne`,projets:null,membres:[e],groupe:null,regroupement:`personne`,recherche:``}}function Wt(e){return{type:`personne`,projets:null,membres:null,groupe:e,regroupement:`personne`,recherche:``}}function Gt(e,t){return e.type===`personne`&&e.groupe===null&&t.membreId!==null&&e.membres?.length===1&&e.membres[0]===t.membreId}function Kt(e){return e.groupes.get(`enfants`)??[...e.groupes.values()].find(e=>e.regle_auto===`enfant`)??null}function qt(e,t){return e.profil===`ecran`?{vue:Wt(Kt(t)?.id??null),bandeau:null}:(e.profil===`parent`||e.profil===`enfant`)&&e.membre_id?{vue:Ut(e.membre_id),bandeau:null}:e.profil===`parent`?{vue:Y(),bandeau:`sans_membre`}:{vue:Y(),bandeau:`lecture`}}function Jt(e,t){let{archiver_fait:n,archiver_fait_apres_jours:r}=e.reglages;return[...e.tickets.values()].filter(e=>!Et(e,t,n,r))}function Yt(e){return e.normalize(`NFD`).replace(/[̀-ͯ]/g,``).toLowerCase().trim()}function Xt(e,t,n){return!!(e.assignes.some(e=>t.has(e))||e.assignes.length===0&&(e.groupe&&n.groupes.get(e.groupe)?.membres.some(e=>t.has(e))||e.statut===`idee`&&e.cree_par&&t.has(e.cree_par)))}function X(e,t){return e.groupe?[...t.groupes.get(e.groupe)?.membres??[]]:e.membres}function Zt(e,t,n){let r=Jt(e,n);if(t.projets){let e=new Set(t.projets);r=r.filter(t=>e.has(t.projet))}let i=X(t,e);if(i){let n=new Set(i);r=r.filter(r=>Xt(r,n,e)||t.groupe!==null&&r.groupe===t.groupe)}let a=t.type===`globale`?Yt(t.recherche):``;return a&&(r=r.filter(e=>Yt([e.titre,...e.etiquettes].join(` `)).includes(a))),r}function Qt(e){let t=Object.fromEntries(U.map(e=>[e,[]]));for(let n of J(e))t[n.statut].push(n);return t}function $t(e,t){let n=[],r=/* @__PURE__ */ new Set;for(let i of t.projets.values()){let t=e.filter(e=>e.projet===i.id);t.forEach(e=>r.add(e.id)),t.length!==0&&n.push({cle:`projet:${i.id}`,type:`projet`,titre:i.nom,projet:i,archive:i.archive,tickets:J(t)})}let i=e.filter(e=>!r.has(e.id));return i.length&&n.push({cle:`projet:?`,type:`sans`,titre:F.carte.projetInconnu,tickets:J(i)}),n}function en(e,t){return e.filter(e=>e.assignes.includes(t)||e.statut===`idee`&&e.assignes.length===0&&e.cree_par===t)}function tn(e,t,n){let r=n.membres?new Set(n.membres):null,i=[],a=/* @__PURE__ */ new Set;for(let o of t.membres.values()){if(r&&!r.has(o.id))continue;let t=en(e,o.id);t.forEach(e=>a.add(e.id)),(t.length!==0||n.garderVides)&&i.push({cle:`membre:${o.id}`,type:`membre`,titre:o.prenom,membre:o,tickets:J(t)})}if(!n.complets)return i;let o=/* @__PURE__ */ new Map;for(let t of e)a.has(t.id)||t.assignes.length>0||!t.groupe||t.statut===`idee`||(o.set(t.groupe,[...o.get(t.groupe)??[],t]),a.add(t.id));let s=[...[...t.groupes.keys()].filter(e=>o.has(e)),...[...o.keys()].filter(e=>!t.groupes.has(e))];for(let e of s){let n=t.groupes.get(e),r=n?.nom??e;i.push({cle:`groupe:${e}`,type:`groupe`,titre:F.personne.aPrendreCouloir(r),groupe:n,tickets:J(o.get(e)??[])})}let c=e.filter(e=>!a.has(e.id));return c.length&&i.push({cle:`sans`,type:`sans`,titre:F.personne.sansResponsable,tickets:J(c)}),i}function nn(e,t){return J(e.filter(e=>e.groupe===t&&e.assignes.length===0&&e.statut!==`idee`&&e.statut!==`fait`))}function rn(e,t,n){let r=new Set(X(t,e)??[...e.membres.keys()]),i=[];for(let a of e.groupes.values()){if(!(t.groupe===a.id||a.membres.some(e=>r.has(e))))continue;let e=nn(n,a.id);e.length&&i.push({groupe:a,tickets:e})}return i}function an(e,t){let n=e.membres.get(t);if(!n||n.role!==`enfant`||!e.reglages.limite_en_cours_active)return null;let r=nt(e,t),i=e.reglages.limite_en_cours;return{n:r,limite:i,atteint:r>=i}}function on(e,t){let n=e.filter(e=>e.assignes.includes(t)),r=e=>n.filter(t=>t.statut===e).length;return F.personne.resume(r(`en_cours`),r(`a_faire`),r(`en_attente`))}function sn(e,t){let n=0;for(let r of e.tickets.values())(r.statut===`a_faire`||r.statut===`en_cours`)&&r.assignes.includes(t)&&(n+=1);return n}function cn(e){let t=e.filter(e=>e.statut!==`idee`);return{total:t.length,idees:e.length-t.length,faits:t.filter(e=>e.statut===`fait`).length}}function ln(e,t){return e.filter(e=>e.projet===t&&(e.statut===`a_faire`||e.statut===`en_cours`||e.statut===`en_attente`)).length}function un(e,t){return F.compteur(e,t.archiver_fait?F.faitsRecents(t.archiver_fait_apres_jours):F.faitsTous)}function Z(e){return[...e.projets.values()].filter(e=>!e.archive)}function dn(e){return[...e.groupes.values()].filter(e=>e.id!==`tout_le_monde`&&e.regle_auto!==`tous`)}function fn(e,t,n){let r=new Set(e??n);r.has(t)?r.delete(t):r.add(t);let i=n.filter(e=>r.has(e));return i.length===0||i.length===n.length?null:i}B(`kf-barre-filtres`,class extends V{static properties={ctx:{attribute:!1},vue:{attribute:!1},compteur:{type:String}};constructor(){super(),this.compteur=``}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=Z(e),n=t.map(e=>e.id),r=new Set(this.vue.projets??n),i=[...e.membres.values()],a=i.map(e=>e.id),o=this.vue.groupe===null?this.vue.membres:null,s=[[`aucun`,F.filtres.aucun],[`projet`,F.filtres.projet],[`personne`,F.filtres.personne]];return D`<div class="filtres" role="group" aria-label=${F.filtres.groupe}>
      <span class="etiquette-filtre">${F.filtres.projets}</span>
      <div class="groupe-puces">
        ${t.map(e=>D`<button
            type="button"
            class="puce"
            aria-pressed=${r.has(e.id)?`true`:`false`}
            @click=${()=>this._changer({projets:fn(this.vue.projets,e.id,n)})}
          >
            <span class="pastille" style=${H({background:q(e.couleur)})}></span>${e.nom}
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${F.filtres.personnes}</span>
      <div class="groupe-puces">
        <button
          type="button"
          class="puce"
          aria-pressed=${this.vue.groupe===null&&this.vue.membres===null?`true`:`false`}
          @click=${()=>this._changer({groupe:null,membres:null})}
        >
          ${F.filtres.toutLeMonde}
        </button>
        ${dn(e).map(e=>D`<button
            type="button"
            class="puce"
            aria-pressed=${this.vue.groupe===e.id?`true`:`false`}
            @click=${()=>this._changer({groupe:e.id,membres:null})}
          >
            ${e.nom}
          </button>`)}
        ${i.map(e=>D`<button
            type="button"
            class="puce avatar-seul"
            aria-label=${e.prenom}
            title=${e.prenom}
            aria-pressed=${o?.includes(e.id)?`true`:`false`}
            @click=${()=>this._changer({groupe:null,membres:fn(o??[],e.id,a)??null})}
          >
            <kf-avatar .membre=${e} .taille=${32}></kf-avatar>
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${F.filtres.regrouper}</span>
      <div class="segment">
        ${s.map(([e,t])=>D`<button
            type="button"
            aria-pressed=${this.vue.regroupement===e?`true`:`false`}
            @click=${()=>this._changer({regroupement:e})}
          >
            ${t}
          </button>`)}
      </div>
      <span class="compteur">${this.compteur}</span>
    </div>`}}),B(`kf-confirmation`,class extends V{static properties={titreTicket:{type:String}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.titreTicket=``}firstUpdated(){kt(this.querySelector(`dialog`)),this.querySelector(`button.annuler`)?.focus()}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){return D`<dialog
      role="alertdialog"
      aria-labelledby="kf-titre-confirmation"
      @cancel=${this._annuler}
      @click=${e=>At(e)&&this._annuler()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-confirmation">${F.confirmation.titre}</h2>
        <p>${this.titreTicket}</p>
        <p>${F.confirmation.texte}</p>
        <div class="boutons">
          <button type="button" class="bouton annuler" @click=${this._annuler}>
            ${F.actions.annuler}
          </button>
          <button type="button" class="bouton primaire confirmer" @click=${()=>this.surConfirmer()}>
            ${F.actions.ecarter}
          </button>
        </div>
      </div>
    </dialog>`}}),B(`kf-dialogue-attente`,class extends V{static properties={ticket:{attribute:!1},aujourdhui:{type:String},_motif:{state:!0},_relance:{state:!0}};surValider=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.aujourdhui=``,this._motif=``,this._relance=``}firstUpdated(){kt(this.querySelector(`dialog`)),this.querySelector(`input[name=motif]`)?.focus()}_valider(e){e.preventDefault();let t=this._motif.trim();!t||t.length>200||this.surValider({motif:t,relance_le:this._relance||null})}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){let e=this._motif.trim().length===0;return D`<dialog
      aria-labelledby="kf-titre-attente"
      @cancel=${this._annuler}
      @click=${e=>At(e)&&this._annuler()}
    >
      <form class="dialogue" method="dialog" @submit=${this._valider}>
        <h2 id="kf-titre-attente">${F.attente.titre(this.ticket.titre)}</h2>
        <label>
          ${F.attente.motif}
          <input
            name="motif"
            type="text"
            required
            maxlength=${200}
            placeholder=${F.attente.exemple}
            .value=${this._motif}
            @input=${e=>this._motif=e.target.value}
          />
        </label>
        <label>
          ${F.attente.relance}
          <input
            name="relance"
            type="date"
            min=${this.aujourdhui}
            .value=${this._relance}
            @input=${e=>this._relance=e.target.value}
          />
        </label>
        <div class="boutons">
          <button type="button" class="bouton" @click=${this._annuler}>${F.actions.annuler}</button>
          <button type="submit" class="bouton primaire" ?disabled=${e}>${F.attente.valider}</button>
        </div>
      </form>
    </dialog>`}});var pn=ze(class extends Be{constructor(e){if(super(e),e.type!==I.PROPERTY&&e.type!==I.ATTRIBUTE&&e.type!==I.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!Ue(e))throw Error("`live` bindings can only contain a single expression")}render(e){return e}update(e,[t]){if(t===O||t===k)return t;let n=e.element,r=e.name;if(e.type===I.PROPERTY){if(t===n[r])return O}else if(e.type===I.BOOLEAN_ATTRIBUTE){if(!!t===n.hasAttribute(r))return O}else if(e.type===I.ATTRIBUTE&&n.getAttribute(r)===t+``)return O;return Ke(e),t}});function mn(e){switch(e){case`deconnecte`:return F.etat.deconnecte;case`indisponible`:return F.etat.indisponible;case`session_expiree`:return F.etat.sessionExpiree;default:return``}}var hn=D`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"></path>
</svg>`,gn=D`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`;B(`kf-entete`,class extends V{static properties={ctx:{attribute:!1},vue:{attribute:!1},epinglees:{attribute:!1},courante:{attribute:!1},etatClient:{type:String},etroit:{type:Boolean},menuVues:{type:Boolean},enfant:{attribute:!1},ecran:{type:Boolean}};surOnglet=()=>void 0;surRecherche=()=>void 0;surMenuVues=()=>void 0;surPasMoi=()=>void 0;constructor(){super(),this.ctx=null,this.vue=null,this.epinglees=[],this.courante=null,this.etatClient=`arrete`,this.etroit=!1,this.menuVues=!1,this.enfant=null,this.ecran=!1}_menuHA(){this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}_indicateur(){return D`<span class="puce-etat" role="status" aria-live="polite">${mn(this.etatClient)}</span>`}_choixCourant(){return this.vue?this.courante?`enr:${this.courante}`:this.ctx&&Gt(this.vue,this.ctx.acteur)?`mes-taches`:this.vue.type:``}_qui(){return this.enfant?D`<span class="qui"
        ><kf-avatar .membre=${this.enfant} .taille=${36}></kf-avatar>${F.ecran.tuEs(this.enfant.prenom)}</span
      >
      <button type="button" class="bouton" @click=${()=>this.surPasMoi()}>${F.ecran.pasMoi}</button>`:k}_etroit(){let e=this._choixCourant(),t=this.ctx?.acteur,n=t?.membreId?this.ctx?.etat.membres.get(t.membreId):void 0,r=[...t?.membreId?[[`mes-taches`,F.vues.mesTaches]]:[],[`globale`,F.vues.globale],[`projet`,F.vues.projet],[`personne`,F.vues.personne],...this.epinglees.map(e=>[`enr:${e.id}`,e.nom])];return D`<header class="entete">
      <button type="button" class="bouton-icone" aria-label=${F.mobile.menu} @click=${this._menuHA}>
        ${hn}
      </button>
      <h1>${F.titre}</h1>
      ${this._indicateur()}
      ${n&&!this.enfant?D`<kf-avatar .membre=${n} .taille=${36}></kf-avatar>`:k}
      ${this.vue&&(!this.ecran||this.enfant)?D`<select
            class="liste-vues"
            aria-label=${F.vues.choisir}
            .value=${pn(e)}
            @change=${e=>this.surOnglet(e.target.value)}
          >
            ${r.map(([t,n])=>D`<option value=${t} ?selected=${t===e}>${n}</option>`)}
          </select>`:k}
      ${this.menuVues?D`<button type="button" class="bouton petit" @click=${()=>this.surMenuVues()}>
            ${F.vues.menu}
          </button>`:k}
      ${this._qui()}
    </header>`}render(){if(this.etroit)return this._etroit();let e=this.vue,t=[[`globale`,F.vues.globale],[`projet`,F.vues.projet],[`personne`,F.vues.personne]],n=e&&!(this.ecran&&!this.enfant);return D`<header class="entete">
      <h1>${F.titre}</h1>
      ${n?D`<nav class="onglets-vues" aria-label=${F.vues.menu}>
            ${t.map(([t,n])=>D`<button
                type="button"
                aria-current=${!this.courante&&e?.type===t?`page`:`false`}
                @click=${()=>this.surOnglet(t)}
              >
                ${n}
              </button>`)}
            ${this.epinglees.map(e=>D`<button
                type="button"
                data-vue=${e.id}
                aria-current=${this.courante===e.id?`page`:`false`}
                @click=${()=>this.surOnglet(`enr:${e.id}`)}
              >
                ${e.nom}
              </button>`)}
          </nav>`:k}
      ${this._indicateur()}
      <span class="espace"></span>
      ${e?.type===`globale`?D`<label class="recherche">
            ${gn}
            <input
              type="search"
              placeholder=${F.filtres.rechercher}
              aria-label=${F.filtres.rechercher}
              .value=${e.recherche}
              @input=${e=>this.surRecherche(e.target.value)}
            />
          </label>`:k}
      ${this.menuVues?D`<button type="button" class="bouton" aria-haspopup="dialog" @click=${()=>this.surMenuVues()}>
            ${F.vues.menu}
          </button>`:k}
      ${this._qui()}
    </header>`}});var Q=`kanban_familial_vues`,_n=[`globale`,`projet`,`personne`],vn=[`aucun`,`projet`,`personne`],yn=e=>e===null||Array.isArray(e)&&e.every(e=>typeof e==`string`);function bn(e){if(!e||typeof e!=`object`)return null;let t=e;return typeof t.id!=`string`||!t.id||typeof t.nom!=`string`||t.nom.trim().length===0||t.nom.length>40||!_n.includes(t.type)||!vn.includes(t.regroupement)||!yn(t.projets)||!yn(t.membres)||t.groupe!==null&&typeof t.groupe!=`string`||typeof t.epinglee!=`boolean`?null:{id:t.id,nom:t.nom,type:t.type,projets:t.projets,membres:t.membres,groupe:t.groupe,regroupement:t.regroupement,epinglee:t.epinglee}}function xn(e){if(!e||typeof e!=`object`)return[];let t=e;if(t.version!==1||!Array.isArray(t.vues))return[];let n=[];for(let e of t.vues){let t=bn(e);if(t&&!n.some(e=>e.id===t.id)&&n.push(t),n.length>=20)break}return n}function Sn(e){return{version:1,vues:[...e]}}function Cn(e,t){if(t.length>=20)return F.vues.tropDeVues;let n=e.trim();return n?n.length>40?F.vues.nomLong:null:F.vues.nomVide}function wn(){try{if(typeof crypto<`u`&&typeof crypto.randomUUID==`function`)return crypto.randomUUID()}catch{}return`vue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}function Tn(e,t){return{id:wn(),nom:e.trim(),type:t.type,projets:t.projets?[...t.projets]:null,membres:t.membres?[...t.membres]:null,groupe:t.groupe,regroupement:t.regroupement,epinglee:!1}}function En(e,t){let n=e.projets?.filter(e=>t.projets.has(e))??null,r=e.membres?.filter(e=>t.membres.has(e))??null,i=e.groupe&&t.groupes.has(e.groupe)?e.groupe:null;return{type:e.type,projets:n&&n.length?n:null,membres:r&&r.length?r:null,groupe:i,regroupement:e.regroupement,recherche:``}}var Dn=class{connexion;stockageLocal;_local=!1;_charge=!1;constructor(e,t){this.connexion=e,this.stockageLocal=t}get local(){return this._local}get charge(){return this._charge}async charger(){if(this.connexion)try{let e=await this.connexion.sendMessagePromise({type:`frontend/get_user_data`,key:Q});return this._local=!1,this._charge=!0,xn(e?.value)}catch(e){if(Ne(e)!==`unknown_command`)return console.warn(`Kanban familial : vues non lues`,e),null;console.warn(`Kanban familial : vues lues dans localStorage`,e)}return this._local=!0,this._charge=!0,this._chargerLocal()}async enregistrer(e){if(!this._charge)return!1;let t=Sn(e);if(!this._local&&this.connexion)try{return await this.connexion.sendMessagePromise({type:`frontend/set_user_data`,key:Q,value:t}),!0}catch(e){return console.warn(`Kanban familial : vues non enregistrées`,e),!1}try{return this.stockageLocal?(this.stockageLocal.setItem(Q,JSON.stringify(t)),!0):!1}catch{return!1}}_chargerLocal(){try{let e=this.stockageLocal?.getItem(Q);return e?xn(JSON.parse(e)):[]}catch{return[]}}};B(`kf-menu-vues`,class extends V{static properties={vues:{attribute:!1},_nom:{state:!0},_erreur:{state:!0}};surEnregistrer=async()=>null;surOuvrir=()=>void 0;surEpingler=()=>void 0;surSupprimer=()=>void 0;surFermer=()=>void 0;constructor(){super(),this.vues=[],this._nom=``,this._erreur=``}firstUpdated(){kt(this.querySelector(`dialog`)),this.querySelector(`input[name=nom]`)?.focus()}_fermer=e=>{e?.preventDefault(),this.surFermer()};async _enregistrer(e){e.preventDefault();let t=await this.surEnregistrer(this._nom);this._erreur=t??``,t||(this._nom=``)}render(){return D`<dialog
      aria-labelledby="kf-titre-vues"
      @cancel=${this._fermer}
      @click=${e=>At(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-vues">${F.vues.menu}</h2>
        <form @submit=${this._enregistrer} style="display:flex;flex-direction:column;gap:8px">
          <label>
            ${F.vues.enregistrer}
            <input
              name="nom"
              type="text"
              maxlength=${50}
              placeholder=${F.vues.nom}
              aria-label=${F.vues.nom}
              .value=${this._nom}
              @input=${e=>this._nom=e.target.value}
            />
          </label>
          ${this._erreur?D`<span class="erreur" role="alert">${this._erreur}</span>`:k}
          <div class="boutons">
            <button type="submit" class="bouton primaire">${F.vues.valider}</button>
          </div>
        </form>
        ${this.vues.length===0?D`<p class="mention">${F.vues.aucune}</p>`:D`<ul class="liste-vues-enregistrees">
              ${this.vues.map(e=>D`<li data-vue=${e.id}>
                  <span class="nom">${e.nom}</span>
                  <button type="button" class="bouton petit ouvrir" @click=${()=>this.surOuvrir(e.id)}>
                    ${F.vues.ouvrir}
                  </button>
                  <button type="button" class="bouton petit epingler" @click=${()=>this.surEpingler(e.id)}>
                    ${e.epinglee?F.vues.desepingler:F.vues.epingler}
                  </button>
                  <button type="button" class="bouton petit supprimer" @click=${()=>this.surSupprimer(e.id)}>
                    ${F.vues.supprimer}
                  </button>
                </li>`)}
            </ul>`}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${F.vues.fermer}</button>
        </div>
      </div>
    </dialog>`}});var On=D`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="2" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
  <rect x="7" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
</svg>`,kn=D`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="1.5" y="2.5" width="9" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="none"></rect>
  <path d="M1.5 5h9M4 1v3M8 1v3" stroke="currentColor" stroke-width="1.3"></path>
</svg>`,An=D`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <path d="M6 1l5 9H1z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"></path>
  <path d="M6 5v2.2M6 8.6v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path>
</svg>`;B(`kf-carte`,class extends V{static properties={ctx:{attribute:!1},ticket:{attribute:!1},couloir:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean},prendre:{type:Boolean},fixe:{type:Boolean}};constructor(){super(),this.couloir=``,this.membreCouloir=null,this.perso=!1,this.prendre=!1,this.fixe=!1}_action(e,t){t.stopPropagation(),this.ctx.action({type:e,ticketId:this.ticket.id})}_ouvrir(){this.ctx.action({type:`apercu`,ticketId:this.ticket.id})}_surClic(e){e.target.closest(`button`)||this.querySelector(`[data-glisser]`)||this._ouvrir()}_surTouche(e){e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),this._ouvrir())}_avatars(){let{etat:e}=this.ctx,t=this.ticket;if(t.assignes.length===0)return t.groupe?D`<span class="groupe-a-prendre">${e.groupes.get(t.groupe)?.nom??t.groupe} · ${F.carte.aPrendre}</span>`:k;let n=t.assignes.slice(0,3),r=t.assignes.length-n.length,i=t.assignes.map(t=>e.membres.get(t)?.prenom??`?`).join(`, `);return D`<span class="avatars" title=${i}>
      ${n.map(t=>{let n=e.membres.get(t);return n?D`<kf-avatar .membre=${n} .taille=${28}></kf-avatar>`:k})}
      ${r>0?D`<span class="plus">${F.carte.plus(r)}</span>`:k}
      <span class="visuellement-cache">${i}</span>
    </span>`}_echeance(){let e=this.ticket,{maintenant:t}=this.ctx;if(e.statut===`fait`)return e.fait_le?D`<span class="echeance">${F.carte.faitLe(St(e.fait_le))}</span>`:k;if(!e.echeance)return k;if(_t(e,t)){let t=`${xt(e.echeance.date)}${e.echeance.heure?` à ${e.echeance.heure}`:``}`;return D`<span class="echeance en-retard">${An}${F.carte.enRetard} · ${t}</span>`}return D`<span class="echeance">${kn}${Tt(e.echeance,t)}</span>`}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r,glisse:i}=this.ctx,a=this.ticket,o=e.projets.get(a.projet),s=r.has(a.id),c=!this.fixe&&n&&!s&&!i&&W(t,a,a.statut),l=a.statut===`idee`,u=[`carte`,l?`idee`:``,a.statut===`fait`?`faite`:``,s?`envoi`:``,i?.ticketId===a.id?`source`:``].filter(Boolean).join(` `),d=a.cree_par?e.membres.get(a.cree_par):void 0,f=this.membreCouloir===null?[]:a.assignes.filter(e=>e!==this.membreCouloir).map(t=>e.membres.get(t)?.prenom).filter(e=>!!e),p=!n||s,m=t.ecranPartage,h=l&&G(t,a),g=this.perso&&st(t,a),ee=this.prendre&&ot(t,a,e),te=l&&a.assignes.length===0?k:this._avatars(),_=this._echeance(),v=te===k&&_===k?null:D`${te} ${_}`;return D`<article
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
        <span class="pastille" style=${H({background:q(o?.couleur)})}></span>
        ${o?.nom??F.carte.projetInconnu}
        ${a.priorite===`haute`?D`<span class="prioritaire">${F.carte.prioritaire}</span>`:k}
      </span>
      <span class="titre">${a.titre}</span>
      ${a.statut===`en_attente`&&a.attente?D`<span class="attente"
            >${On}<span
              >${a.attente.motif}${a.attente.relance_le?` · ${F.carte.relance(xt(a.attente.relance_le))}`:``}</span
            ></span
          >`:k}
      ${l?D`<span class="mention">
            ${d?D`<kf-avatar .membre=${d} .taille=${24}></kf-avatar>
                  ${F.carte.proposeePar(d.prenom)}`:F.carte.ideeProposee}
          </span>`:k}
      ${v?D`<span class="pied">${v}</span>`:k}
      ${f.length?D`<span class="mention">${F.carte.avec(f.join(`, `))}</span>`:k}
      ${h||g||ee?D`<span class="actions-carte">
            ${h?D`<button
                    type="button"
                    class="bouton succes petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`valider`,e)}
                  >
                    ${F.actions.valider}
                  </button>
                  <button
                    type="button"
                    class="bouton petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`ecarter`,e)}
                  >
                    ${F.actions.ecarter}
                  </button>`:k}
            ${g?D`<button
                  type="button"
                  class="bouton petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`rendre`,e)}
                >
                  ${m?F.actions.rendreEcran:F.actions.rendre}
                </button>`:k}
            ${ee?D`<button
                  type="button"
                  class="bouton primaire petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`prendre`,e)}
                >
                  ${m?F.actions.prendreEcran:F.actions.prendre}
                </button>`:k}
          </span>`:k}
    </article>`}}),B(`kf-a-prendre`,class extends V{static properties={ctx:{attribute:!1},groupe:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.tickets=[]}render(){let e=F.personne.aPrendre(this.groupe.nom);return D`<section class="bloc" aria-label=${e}>
      <div>
        <h2>${e}</h2>
        <span class="aide">${F.personne.aPrendreAide}</span>
      </div>
      <div class="liste">
        ${z(this.tickets,e=>e.id,e=>D`<kf-carte
            .ctx=${this.ctx}
            .ticket=${e}
            .couloir=${`prendre:${this.groupe.id}`}
            .prendre=${!0}
            .fixe=${!0}
          ></kf-carte>`)}
      </div>
    </section>`}}),B(`kf-a-valider`,class extends V{static properties={ctx:{attribute:!1},idees:{attribute:!1}};constructor(){super(),this.idees=[]}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=J(this.idees);return D`<section class="bloc a-valider" aria-labelledby="kf-titre-a-valider">
      <div class="tete-colonne">
        <h2 id="kf-titre-a-valider">${F.personne.aValider}</h2>
        <span class="nombre">${i.length}</span>
      </div>
      ${i.length===0?D`<span class="aide">${F.personne.rienAValider}</span>`:k}
      ${z(i,e=>e.id,i=>{let a=i.cree_par?e.membres.get(i.cree_par):void 0,o=!n||r.has(i.id)||!G(t,i);return D`<div class="ligne-valider" data-ticket=${i.id}>
            <kf-avatar .membre=${a} .taille=${36}></kf-avatar>
            <button
              type="button"
              class="texte"
              style="border:0;background:none;padding:0;text-align:left"
              @click=${()=>this.ctx.action({type:`apercu`,ticketId:i.id})}
            >
              <span class="genre"
                >${a?F.personne.ideeDe(a.prenom):F.carte.ideeProposee}</span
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
              ${F.actions.valider}
            </button>
            <button
              type="button"
              class="bouton petit"
              ?disabled=${o}
              @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
            >
              ${F.actions.ecarter}
            </button>
            </span>
          </div>`})}
    </section>`}}),B(`kf-colonne`,class extends V{static properties={ctx:{attribute:!1},statut:{type:String},tickets:{attribute:!1},zone:{type:String},couloir:{type:String},cellule:{type:Boolean},indication:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean}};constructor(){super(),this.tickets=[],this.zone=``,this.couloir=``,this.cellule=!1,this.indication=``,this.membreCouloir=null,this.perso=!1}render(){let{ctx:e,statut:t,tickets:n}=this,r=e.glisse,i=!!r?.zonesInterdites.has(this.zone),a=r?.cible?.zoneId===this.zone,o=null,s=!1;if(a&&r?.cible){let e=n.filter(e=>e.id!==r.ticketId);r.cible.index>=e.length?s=!0:o=e[r.cible.index].id}let c=F.colonnes[t],l=t===`en_cours`&&e.actif&&rt(e.acteur,e.etat);return D`<section
      class=${[`colonne`,this.cellule?`cellule`:``,i?`interdite`:``,a?`survolee`:``].filter(Boolean).join(` `)}
      aria-label=${c}
      data-zone=${this.zone}
      data-statut=${t}
      data-couloir=${this.couloir}
      data-defile
    >
      ${this.cellule?k:D`<div class="tete-colonne">
            <span
              class="pastille grande"
              style=${H({background:K[t]})}
            ></span>
            <h2>${c}</h2>
            <span class="nombre">${n.length}</span>
            ${this.indication?D`<span class="indication">${this.indication}</span>`:k}
          </div>`}
      ${l?D`<span class="message-limite" role="note"
            >${F.erreurs.limiteMessage(e.etat.reglages.limite_en_cours)}</span
          >`:k}
      ${z(n,e=>`${this.couloir}:${e.id}`,t=>D`${o===t.id?D`<div class="emplacement" aria-hidden="true"></div>`:k}
          <kf-carte
            .ctx=${e}
            .ticket=${t}
            .couloir=${this.couloir}
            .membreCouloir=${this.membreCouloir}
            .perso=${this.perso}
          ></kf-carte>`)}
      ${s?D`<div class="emplacement" aria-hidden="true"></div>`:k}
    </section>`}});function jn(e,t){return t===`idee`?F.indications.idee:t===`fait`&&e.etat.reglages.archiver_fait?F.indicationFait(e.etat.reglages.archiver_fait_apres_jours):``}B(`kf-tableau`,class extends V{static properties={ctx:{attribute:!1},tickets:{attribute:!1},couloirs:{attribute:!1},statuts:{attribute:!1}};constructor(){super(),this.tickets=[],this.couloirs=null,this.statuts=U}_teteCouloir(e){if(e.type===`membre`&&e.membre){let t=e.membre?an(this.ctx.etat,e.membre.id):null;return D`<div class="tete-couloir" role="rowheader">
        <span class="nom"><kf-avatar .membre=${e.membre} .taille=${32}></kf-avatar>${e.titre}</span>
        ${t?D`<span class="badge-en-cours ${t.atteint?`atteint`:``}"
              >${F.personne.enCours(t.n,t.limite)}</span
            >`:k}
      </div>`}return e.type===`groupe`?D`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><kf-avatar .pointille=${!0} .texte=${Mt(e.groupe?.nom??`?`)} .taille=${32}></kf-avatar
          >${e.titre}</span
        >
      </div>`:e.type===`projet`&&e.projet?D`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><span class="pastille grande" style=${H({background:q(e.projet.couleur)})}></span
          >${e.titre}</span
        >
        ${e.archive?D`<span class="mention">${F.carte.archive}</span>`:k}
      </div>`:D`<div class="tete-couloir" role="rowheader"><span class="nom">${e.titre}</span></div>`}_colonnes(){let e=Qt(this.tickets);return D`<div class="defile-horizontal" data-defile>
      <div class="grille" style=${H({gridTemplateColumns:`repeat(${this.statuts.length}, minmax(180px, 1fr))`})}>
        ${this.statuts.map(t=>D`<kf-colonne
            .ctx=${this.ctx}
            .statut=${t}
            .tickets=${e[t]}
            .zone=${`:${t}`}
            .couloir=${``}
            .indication=${jn(this.ctx,t)}
          ></kf-colonne>`)}
      </div>
    </div>`}render(){if(!this.couloirs)return this._colonnes();let e=Qt([...new Map(this.couloirs.flatMap(e=>e.tickets.map(e=>[e.id,e]))).values()]),t=this.ctx.acteur;return D`<div class="defile-horizontal" data-defile>
      <div
        class="couloirs"
        role="table"
        aria-label=${F.filtres.couloirs}
        style=${H({gridTemplateColumns:`130px repeat(${this.statuts.length}, minmax(150px, 1fr))`})}
      >
        <div class="tete-colonnes" role="row">
          <span role="columnheader"></span>
          ${this.statuts.map(t=>D`<span role="columnheader"
              ><span class="pastille grande" style=${H({background:K[t]})}></span
              >${F.colonnes[t]}<span class="nombre">${e[t].length}</span></span
            >`)}
        </div>
        ${z(this.couloirs,e=>e.cle,e=>{let n=Qt(e.tickets),r=e.type===`membre`?e.membre?.id??null:null;return D`<div class="couloir" role="row" aria-label=${e.titre}>
              ${this._teteCouloir(e)}
              ${this.statuts.map(i=>D`<kf-colonne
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
    </div>`}});function Mn(e,t){let{etat:n,acteur:r}=e,i=[...n.membres.values()],a=i.map(e=>e.id),o=Gt(t,r),s=t.groupe===null?t.membres:null,c=t=>e.action({type:`vue`,vue:t});return D`<div class="filtres" role="group" aria-label=${F.filtres.afficher}>
    <span class="etiquette-filtre">${F.filtres.afficher}</span>
    <div class="groupe-puces">
      ${r.membreId?D`<button
            type="button"
            class="puce"
            aria-pressed=${o?`true`:`false`}
            @click=${()=>c(Ut(r.membreId))}
          >
            ${F.vues.mesTaches}
          </button>`:k}
      ${dn(n).map(e=>D`<button
          type="button"
          class="puce"
          aria-pressed=${t.groupe===e.id?`true`:`false`}
          @click=${()=>c(Wt(e.id))}
        >
          ${e.nom}
        </button>`)}
      <span class="separateur"></span>
      ${i.map(e=>D`<button
          type="button"
          class="puce"
          aria-pressed=${!o&&s?.includes(e.id)?`true`:`false`}
          @click=${()=>{let n=fn(o?[]:s??[],e.id,a);c({...t,groupe:null,membres:n??a})}}
        >
          <kf-avatar .membre=${e} .taille=${28}></kf-avatar>${e.prenom}
        </button>`)}
    </div>
    <span class="compteur">${F.filtres.tousLesProjets}</span>
  </div>`}B(`kf-vue-personne`,class extends V{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.visibles=[],this.tickets=[]}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r}=e,i=Gt(t,r),a=X(t,n)??[...n.membres.keys()],o=tn(this.tickets,n,{membres:a,garderVides:!0,complets:!1}),s=this.visibles.filter(e=>e.statut===`idee`);return D`${Mn(e,t)}
      ${i&&r.membreId?D`<div class="titre-mes-taches">
            <h2>${F.vues.mesTaches}</h2>
            <span class="mention">${on(this.visibles,r.membreId)}</span>
          </div>`:k}
      ${i&&r.profil===`parent`?D`<kf-a-valider .ctx=${e} .idees=${s}></kf-a-valider>`:k}
      ${rn(n,t,this.visibles).map(t=>D`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`)}
      <kf-tableau .ctx=${e} .tickets=${this.tickets} .couloirs=${o}></kf-tableau>`}});var Nn=D`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M4 3l9 5-9 5z" fill="currentColor"></path>
</svg>`,Pn=D`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 8.5l3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;function Fn(e){return e?U.filter(e=>e!==`idee`):[...U]}B(`kf-mobile`,class extends V{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1},onglet:{type:String}};constructor(){super(),this.visibles=[],this.tickets=[],this.onglet=`en_cours`}_boutonRapide(e){let{acteur:t,etat:n,actif:r,enEnvoi:i}=this.ctx;if(!t.membreId||!e.assignes.includes(t.membreId))return k;let a=!r||i.has(e.id);return e.statut===`a_faire`&&W(t,e,`en_cours`)&&!it(t,e,`en_cours`,n)?D`<button
        type="button"
        class="bouton-rapide go"
        aria-label=${`${F.actions.goLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`en_cours`})}
      >
        ${Nn}${F.actions.go}
      </button>`:e.statut===`en_cours`&&W(t,e,`fait`)?D`<button
        type="button"
        class="bouton-rapide fini"
        aria-label=${`${F.actions.finiLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`fait`})}
      >
        ${Pn}${F.actions.fini}
      </button>`:k}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r,glisse:i}=e,a=Gt(t,r),o=Fn(a),s=o.includes(this.onglet)?this.onglet:o[0],c=Qt(this.tickets),l=c[s],u=`mobile:${s}`,d=null,f=!1;if(i?.cible?.zoneId===u){let e=l.filter(e=>e.id!==i.ticketId);i.cible.index>=e.length?f=!0:d=e[i.cible.index].id}let p=this.visibles.filter(e=>e.statut===`idee`),m=t.projets?.[0]??null;return D`${t.type===`personne`&&!a?Mn(e,t):k}
      ${t.type===`projet`?D`<div class="onglets-projets" role="tablist" aria-label=${F.projet.onglets}>
            ${Z(n).map(n=>D`<button
                type="button"
                role="tab"
                aria-selected=${n.id===m?`true`:`false`}
                @click=${()=>e.action({type:`vue`,vue:{...t,projets:[n.id]}})}
              >
                <span class="pastille" style=${H({background:q(n.couleur)})}></span>${n.nom}
                <span class="nombre-ouverts">${ln(this.visibles,n.id)}</span>
              </button>`)}
          </div>`:k}
      ${a&&r.profil===`parent`?D`<kf-a-valider .ctx=${e} .idees=${p}></kf-a-valider>`:k}
      ${t.type===`personne`?rn(n,t,this.visibles).map(t=>D`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`):k}
      ${a&&r.membreId?D`<div class="titre-mes-taches">
            <h2>${F.vues.mesTaches}</h2>
            <span class="mention">${on(this.visibles,r.membreId)}</span>
          </div>`:k}
      <div class="onglets-colonnes" role="tablist" aria-label=${F.mobile.colonnes}>
        ${o.map(t=>{let n=`onglet:${t}`;return D`<button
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
              ><span class="pastille" style=${H({background:K[t]})}></span>
              ${F.colonnesCourtes[t]}</span
            >
            <span class="nombre">${c[t].length}</span>
          </button>`})}
      </div>
      <div
        class="liste-mobile"
        role="tabpanel"
        aria-label=${F.colonnes[s]}
        data-zone=${u}
        data-statut=${s}
        data-couloir=""
      >
        ${z(l,e=>e.id,t=>D`${d===t.id?D`<div class="emplacement" aria-hidden="true"></div>`:k}
            <div class="ligne-mobile">
              <kf-carte .ctx=${e} .ticket=${t} .perso=${!0}></kf-carte>
              ${this._boutonRapide(t)}
            </div>`)}
        ${f?D`<div class="emplacement" aria-hidden="true"></div>`:k}
        ${l.length===0?D`<div class="vide">${F.mobile.vide}</div>`:k}
      </div>`}}),B(`kf-qui-es-tu`,class extends V{static properties={etat:{attribute:!1}};surChoisir=()=>void 0;render(){let e=[...this.etat.membres.values()].filter(e=>e.role===`enfant`);return e.length===0?D`<div class="bandeau alerte" role="status">${F.ecran.aucunEnfant}</div>`:D`<section class="qui-es-tu" aria-labelledby="kf-titre-qui">
      <h1 id="kf-titre-qui">${F.ecran.quiEsTu}</h1>
      <div class="enfants">
        ${e.map(e=>D`<button type="button" class="bouton-enfant" data-membre=${e.id} @click=${()=>this.surChoisir(e.id)}>
            <kf-avatar .membre=${e} .taille=${128}></kf-avatar>
            <span class="prenom">${e.prenom}</span>
            <span class="taches">${F.ecran.taches(sn(this.etat,e.id))}</span>
          </button>`)}
      </div>
      <span class="note-ecran">${F.ecran.note}</span>
    </section>`}}),B(`kf-vue-projet`,class extends V{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.visibles=[],this.tickets=[]}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=Z(e),n=this.vue.projets?.[0]??null,r=n?e.projets.get(n):void 0;if(!r)return D`<p class="message-central">${F.projet.aucun}</p>`;let i=cn(this.tickets),a=i.total?Math.round(i.faits/i.total*100):0,o=q(r.couleur),s=this.vue.regroupement===`personne`?tn(this.tickets,e,{membres:X(this.vue,e),garderVides:!1,complets:!0}):null;return D`<div class="onglets-projets" role="tablist" aria-label=${F.projet.onglets}>
        ${t.map(e=>D`<button
            type="button"
            role="tab"
            aria-selected=${e.id===n?`true`:`false`}
            @click=${()=>this._changer({projets:[e.id]})}
          >
            <span class="pastille" style=${H({background:q(e.couleur)})}></span>${e.nom}
            <span class="nombre-ouverts">${ln(this.visibles,e.id)}</span>
          </button>`)}
      </div>
      <div class="entete-projet">
        <span class="icone-projet" style=${H({background:o})}
          ><kf-icone .icone=${r.icone} .repli=${[...r.nom][0]??``}></kf-icone
        ></span>
        <div>
          <h2>${r.nom}${r.archive?D` <span class="mention">${F.carte.archive}</span>`:k}</h2>
          <span class="mention">${F.projet.resume(i.total,i.idees)}</span>
        </div>
        <div class="avancement">
          <span class="mention">${F.projet.avancement} · ${F.projet.faits(i.faits,i.total)}</span>
          <span
            class="barre"
            role="progressbar"
            aria-label=${F.projet.avancement}
            aria-valuemin="0"
            aria-valuemax=${i.total}
            aria-valuenow=${i.faits}
            ><span style=${H({width:`${a}%`})}></span
          ></span>
        </div>
        <span class="espace"></span>
        <span class="etiquette-filtre">${F.filtres.couloirs}</span>
        <div class="segment">
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`false`:`true`}
            @click=${()=>this._changer({regroupement:`aucun`})}
          >
            ${F.filtres.aucun}
          </button>
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`true`:`false`}
            @click=${()=>this._changer({regroupement:`personne`})}
          >
            ${F.filtres.parPersonne}
          </button>
        </div>
      </div>
      <kf-tableau .ctx=${this.ctx} .tickets=${this.tickets} .couloirs=${s}></kf-tableau>`}});var In=class{envoyer;notifier;changement;_surcouches=/* @__PURE__ */ new Map;_enEnvoi=/* @__PURE__ */ new Set;constructor(e,t,n){this.envoyer=e,this.notifier=t,this.changement=n}get surcouches(){return this._surcouches}get enEnvoi(){return this._enEnvoi}async deplacer(e){let t=e.ticket.id;return!this._enEnvoi.has(t)&&(this._surcouches.set(t,{statut:e.statut,ordre:e.ordre??2**53-1}),this._executer(t,()=>this.envoyer(e),!0))}action(e,t){return this._enEnvoi.has(e)?Promise.resolve(!1):this._executer(e,t,!1)}annulerSurcouches(){this._surcouches.size!==0&&(this._surcouches.clear(),this.changement())}async _executer(e,t,n){this._enEnvoi.add(e),this.changement();let r=!1,i=null;try{await t(),r=!0}catch(e){i=e}return this._surcouches.delete(e),this._enEnvoi.delete(e),this.changement(),r||this.notifier(Fe(i,n)),r}};function Ln(e,t){if(t.size===0)return e;let n=new Map(e);for(let[e,r]of t){let t=n.get(e);t&&n.set(e,{...t,statut:r.statut,ordre:r.ordre})}return n}var Rn=12e4,zn=class{surRetour;horloge;delai;_enfant=null;_minuterie=null;constructor(e,t=Ae,n=Rn){this.surRetour=e,this.horloge=t,this.delai=n}get enfantChoisi(){return this._enfant}choisir(e){this._enfant=e,this.activite()}oublier(){this._arreterMinuterie(),this._enfant!==null&&(this._enfant=null,this.surRetour())}activite(){this._enfant!==null&&(this._arreterMinuterie(),this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this.oublier()},this.delai))}verifier(e){if(this._enfant===null)return;let t=e.membres.get(this._enfant);t&&t.role===`enfant`||this.oublier()}arreter(){this._arreterMinuterie()}_arreterMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}};function Bn(e,t){if(e.length===0)return;let n=Math.max(0,Math.min(t,e.length));return n===0?e[0]-1:n===e.length?e[e.length-1]+1:(e[n-1]+e[n])/2}var Vn=(e,t,n)=>t>=e.left&&t<=e.right&&n>=e.top&&n<=e.bottom;function Hn(e,t){if(e.onglet)return e.cartes.length;let n=e.cartes.findIndex(e=>t<(e.rect.top+e.rect.bottom)/2);return n===-1?e.cartes.length:n}function Un(e,t,n,r){let i=[...e].sort((e,t)=>Number(!!t.onglet)-Number(!!e.onglet)).find(e=>Vn(e.rect,t,n));return!i||!i.autorisee||!i.onglet&&i.couloir!==r?null:{zone:i,index:Hn(i,n)}}var $={nom:`repos`},Wn=(e,t,n,r)=>Math.hypot(n-e,r-t);function Gn(e,t){switch(e.nom){case`repos`:return t.type===`bas`?t.pointeur===`doigt`?{etat:{nom:`arme_doigt`,x0:t.x,y0:t.y},effet:`armer_minuterie`}:{etat:{nom:`arme_souris`,x0:t.x,y0:t.y},effet:`aucun`}:{etat:e,effet:`aucun`};case`arme_souris`:return t.type===`deplace`?Wn(e.x0,e.y0,t.x,t.y)>4?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`demarrer`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:$,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`};case`arme_doigt`:return t.type===`minuterie`?{etat:{nom:`glisse`,x:e.x0,y:e.y0},effet:`demarrer`}:t.type===`deplace`?Wn(e.x0,e.y0,t.x,t.y)>8?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:$,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`};case`glisse`:return t.type===`deplace`?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`suivre`}:t.type===`haut`?{etat:$,effet:`deposer`}:t.type===`echap`||t.type===`annule`?{etat:$,effet:`retour`}:{etat:e,effet:`aucun`}}}var Kn=12,qn=e=>({left:e.left,top:e.top,right:e.right,bottom:e.bottom}),Jn=class{hote;options;_etat=$;_ticket=null;_couloir=``;_carte=null;_pointeurId=null;_minuterie=null;_zones=[];_fantome=null;_decalage={x:0,y:0};_dernier={x:0,y:0};_defilement=null;_animation=null;_clicIgnore=null;_ticketClicIgnore=null;constructor(e,t){this.hote=e,this.options=t,e.addController(this)}get ticketGlisse(){return this._etat.nom===`glisse`?this._ticket:null}hostConnected(){this.hote.addEventListener(`pointerdown`,this._surBas),this.hote.addEventListener(`touchstart`,this._surToucher,{passive:!1}),this.hote.addEventListener(`touchmove`,this._surToucher,{passive:!1})}hostDisconnected(){this.hote.removeEventListener(`pointerdown`,this._surBas),this.hote.removeEventListener(`touchstart`,this._surToucher),this.hote.removeEventListener(`touchmove`,this._surToucher),this.annuler(),this._finIgnorerClic()}annuler(){this._etat.nom!==`repos`&&this._appliquer({type:`annule`})}_surBas=e=>{if(this._etat.nom!==`repos`||e.pointerType===`mouse`&&e.button!==0)return;let t=e.composedPath(),n=null;for(let e of t)if(e instanceof HTMLElement){if(e.matches(`button, a, input, select, textarea, [data-sans-glisser]`))return;if(e.dataset.carte!==void 0){n=e;break}}if(!n||!n.hasAttribute(`data-glisser`)||!n.dataset.ticket)return;this._ticket=n.dataset.ticket,this._couloir=n.dataset.couloir??``,this._carte=n,this._pointeurId=e.pointerId;let r=e.pointerType===`touch`?`doigt`:e.pointerType===`pen`?`stylet`:`souris`;this._dernier={x:e.clientX,y:e.clientY},this._ecouter(!0),this._appliquer({type:`bas`,x:e.clientX,y:e.clientY,pointeur:r})};_surDeplace=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`deplace`,x:e.clientX,y:e.clientY}))};_surHaut=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`haut`,x:e.clientX,y:e.clientY}))};_surAnnule=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&this._appliquer({type:`annule`})};_surTouche=e=>{e.key===`Escape`&&this._appliquer({type:`echap`})};_surToucher=e=>{this._etat.nom===`glisse`&&e.cancelable&&e.preventDefault()};_avalerClic=e=>{let t=this._ticketClicIgnore;e.composedPath().some(e=>e instanceof HTMLElement&&e.dataset.carte!==void 0&&e.dataset.ticket===t)&&(e.stopPropagation(),e.preventDefault(),this._finIgnorerClic())};_ignorerProchainClic(e){this._finIgnorerClic(),this._ticketClicIgnore=e,window.addEventListener(`click`,this._avalerClic,{capture:!0}),this._clicIgnore=setTimeout(()=>this._finIgnorerClic(),400)}_finIgnorerClic(){window.removeEventListener(`click`,this._avalerClic,{capture:!0}),this._ticketClicIgnore=null,this._clicIgnore!==null&&(clearTimeout(this._clicIgnore),this._clicIgnore=null)}_surMenu=e=>{this._etat.nom!==`repos`&&e.preventDefault()};_ecouter(e){let t=e?`addEventListener`:`removeEventListener`;window[t](`pointermove`,this._surDeplace),window[t](`pointerup`,this._surHaut),window[t](`pointercancel`,this._surAnnule),window[t](`keydown`,this._surTouche),window[t](`contextmenu`,this._surMenu)}_appliquer(e){let{etat:t,effet:n}=Gn(this._etat,e);this._etat=t;let r=this._ticket;switch(n){case`armer_minuterie`:this._minuterie=setTimeout(()=>{this._minuterie=null,this._appliquer({type:`minuterie`})},300);break;case`demarrer`:this._demarrer();break;case`suivre`:this._suivre();break;case`clic`:this._terminer(),r&&this.options.surClic(r);break;case`deposer`:{let e=Un(this._zones,this._dernier.x,this._dernier.y,this._couloir);this._terminer(),r&&this.options.surDepot(r,e);break}case`retour`:case`abandon`:this._terminer()}}_relever(){let e=this.options.racine(),t=this._ticket;this._zones=!e||!t?[]:[...e.querySelectorAll(`[data-zone]`)].map(e=>{let n={statut:e.dataset.statut,couloir:e.dataset.couloir??``,onglet:e.hasAttribute(`data-onglet`)};return{id:e.dataset.zone??``,...n,autorisee:this.options.autorisee(t,n),rect:qn(e.getBoundingClientRect()),cartes:[...e.querySelectorAll(`[data-carte]`)].filter(e=>e.dataset.ticket!==t).map(e=>({id:e.dataset.ticket??``,rect:qn(e.getBoundingClientRect())}))}})}_demarrer(){let e=this._carte;if(!e||!this._ticket)return;this._relever();let t=e.getBoundingClientRect();this._decalage={x:this._dernier.x-t.left,y:this._dernier.y-t.top};try{this._pointeurId!==null&&e.setPointerCapture(this._pointeurId)}catch{}let n=e.cloneNode(!0);if(n.removeAttribute(`data-carte`),n.removeAttribute(`data-glisser`),n.removeAttribute(`tabindex`),n.removeAttribute(`id`),n.classList.add(`fantome`),n.setAttribute(`aria-hidden`,`true`),Object.assign(n.style,{position:`fixed`,left:`0px`,top:`0px`,width:`${t.width}px`,pointerEvents:`none`,zIndex:`1000`}),(this.options.racine()?.querySelector(`[data-fantome]`)??null??e.parentElement)?.appendChild(n),this._fantome=n,this._placerFantome(),typeof navigator<`u`&&typeof navigator.vibrate==`function`)try{navigator.vibrate(15)}catch{}this.options.surDebut(this._ticket,this._couloir,this._zones.filter(e=>!e.autorisee||!e.onglet&&e.couloir!==this._couloir).map(e=>e.id)),this._suivre()}_placerFantome(){if(!this._fantome)return;let e=this._dernier.x-this._decalage.x,t=this._dernier.y-this._decalage.y;this._fantome.style.transform=`translate(${e}px, ${t}px) rotate(1.5deg)`}_suivre(){this._placerFantome();let e=Un(this._zones,this._dernier.x,this._dernier.y,this._couloir);this.options.surSurvol(e?{zoneId:e.zone.id,index:e.index}:null),this._preparerDefilement()}_preparerDefilement(){let e=this.options.racine(),{x:t,y:n}=this._dernier;if(this._defilement=null,e){for(let r of e.querySelectorAll(`[data-defile]`)){let e=r.getBoundingClientRect();if(t<e.left||t>e.right||n<e.top||n>e.bottom)continue;let i=0,a=0;if(r.scrollWidth>r.clientWidth&&(t<e.left+48?i=-12:t>e.right-48&&(i=Kn)),r.scrollHeight>r.clientHeight&&(n<e.top+48?a=-12:n>e.bottom-48&&(a=Kn)),i||a){this._defilement={el:r,dx:i,dy:a};break}}this._defilement&&this._animation===null&&typeof requestAnimationFrame==`function`&&(this._animation=requestAnimationFrame(this._defiler))}}_defiler=()=>{this._animation=null;let e=this._defilement;e&&this._etat.nom===`glisse`&&(e.el.scrollBy(e.dx,e.dy),this._relever(),this._suivre())};_terminer(){let e=this._fantome!==null;if(this._minuterie!==null&&(clearTimeout(this._minuterie),this._minuterie=null),this._animation!==null&&typeof cancelAnimationFrame==`function`&&cancelAnimationFrame(this._animation),this._animation=null,this._defilement=null,this._ecouter(!1),this._fantome?.remove(),this._fantome=null,this._carte&&this._pointeurId!==null)try{this._carte.releasePointerCapture(this._pointeurId)}catch{}this._carte=null,this._pointeurId=null,this._zones=[],this._etat=$,e&&(this._ticket&&this._ignorerProchainClic(this._ticket),this.options.surFin()),this._ticket=null}},Yn=1,Xn=700;function Zn(e){try{return new URL(e).searchParams.get(`v`)}catch{return null}}var Qn=Zn(import.meta.url);function $n(){try{return typeof localStorage>`u`?null:localStorage}catch{return null}}var er=class extends P{static styles=Ot;static properties={narrow:{type:Boolean},panel:{attribute:!1},route:{attribute:!1},_etat:{state:!0},_etatClient:{state:!0},_vue:{state:!0},_bandeau:{state:!0},_courante:{state:!0},_notifications:{state:!0},_apercu:{state:!0},_attente:{state:!0},_confirmation:{state:!0},_menuVues:{state:!0},_vuesEnregistrees:{state:!0},_enfant:{state:!0},_maintenant:{state:!0},_onglet:{state:!0},_glisse:{state:!0},_largeurEtroite:{state:!0}};versionModule=Qn;horloge=Ae;_hass;_connexion=null;_client=null;_stockage=null;_chargementVues=Promise.resolve();_intervalle=null;_observateurTaille=null;_numeroNotification=0;_minuteriesNotifications=/* @__PURE__ */ new Map;_ecran;_deplacements;_glisser;constructor(){if(super(),Object.prototype.hasOwnProperty.call(this,`hass`)){let e=this.hass;delete this.hass,this._hass=e}this.narrow=!1,this.panel=void 0,this.route=void 0,this._etat=null,this._etatClient=`arrete`,this._vue=null,this._bandeau=null,this._courante=null,this._notifications=[],this._apercu=null,this._attente=null,this._confirmation=null,this._menuVues=!1,this._vuesEnregistrees=[],this._enfant=null,this._maintenant=/* @__PURE__ */ new Date,this._onglet=`en_cours`,this._glisse=null,this._largeurEtroite=!1,this._ecran=new zn(()=>this._retourSelecteur(),{setTimeout:(e,t)=>this.horloge.setTimeout(e,t),clearTimeout:e=>this.horloge.clearTimeout(e)}),this._deplacements=new In(e=>this._exigerClient().deplacer(e.ticket,e.statut,e.ordre,e.attente),e=>this.notifier(e),()=>this.requestUpdate()),this._glisser=new Jn(this,{racine:()=>this.renderRoot,autorisee:(e,t)=>this._zoneAutorisee(e,t),surDebut:(e,t,n)=>{this._glisse={ticketId:e,couloir:t,zonesInterdites:new Set(n),cible:null}},surSurvol:e=>{let t=this._glisse;!t||t.cible?.zoneId===e?.zoneId&&t.cible?.index===e?.index||(this._glisse={...t,cible:e})},surDepot:(e,t)=>this._deposer(e,t),surFin:()=>{this._glisse=null},surClic:e=>{this._apercu=e}})}get hass(){return this._hass}set hass(e){this._hass=e,(e?.connection??null)!==this._connexion&&this.isConnected&&this._demarrerClient()}connectedCallback(){super.connectedCallback(),this._demarrerClient(),this._intervalle=setInterval(()=>{this._maintenant=/* @__PURE__ */ new Date},ut);for(let e of[`pointerdown`,`keydown`,`wheel`,`touchstart`])this.addEventListener(e,this._surActivite,{passive:!0,capture:!0});typeof ResizeObserver<`u`&&(this._observateurTaille=new ResizeObserver(e=>{let t=e[0]?.contentRect.width??0;t>0&&(this._largeurEtroite=t<700)}),this._observateurTaille.observe(this))}disconnectedCallback(){super.disconnectedCallback(),this._arreterClient(),this._ecran.oublier(),this._ecran.arreter(),this._fermerNotifications(),this._intervalle!==null&&clearInterval(this._intervalle),this._intervalle=null;for(let e of[`pointerdown`,`keydown`,`wheel`,`touchstart`])this.removeEventListener(e,this._surActivite,{capture:!0});this._observateurTaille?.disconnect(),this._observateurTaille=null}_surActivite=()=>{this._ecran.activite()};_exigerClient(){if(!this._client)throw{code:3,message:F.erreurs.connexionPerdue};return this._client}_arreterClient(){this._connexion?.removeEventListener(`ready`,this._surPret),this._client?.arreter(),this._client=null,this._connexion=null}_demarrerClient(){let e=this._hass?.connection??null;if(e===this._connexion&&this._client||(this._arreterClient(),!e))return;this._connexion=e;let t={surEtat:e=>this._surEtatClient(e),surInstantane:e=>this._surInstantane(e),surChangements:e=>this._surChangements(e),surMoi:e=>this._surMoi(e),surTicket:e=>this._majEtat(Ft(this._exigerEtat(),e))};this._client=new Re(e,t,this.horloge),this._client.auNomDe=this._enfant,this._client.demarrer(),this._stockage=new Dn(e,$n()),e.addEventListener(`ready`,this._surPret),this._chargerVues()}_surPret=()=>{this._chargerVues()};_chargerVues(){let e=this._stockage;e&&(this._chargementVues=this._chargementVues.then(async()=>{let t=await e.charger();this._stockage===e&&t&&(this._vuesEnregistrees=t)}))}async _vuesPretes(){return await this._chargementVues,this._stockage&&!this._stockage.charge&&(this._chargerVues(),await this._chargementVues),this._stockage?.charge??!1}_exigerEtat(){if(!this._etat)throw Error(`état absent`);return this._etat}_surEtatClient(e){this._etatClient=e,(e===`deconnecte`||e===`indisponible`||e===`session_expiree`)&&(this._deplacements.annulerSurcouches(),this._glisser.annuler(),this._attente=null,this._confirmation=null)}_surInstantane(e){let t=this._etat===null,n=Pt(e);if(t||this._vue===null){let e=qt(n.moi,n);this._vue=e.vue,this._bandeau=e.bandeau}this._majEtat(n)}_surChangements(e){this._etat&&this._majEtat(zt(this._etat,e))}_surMoi(e){this._etat&&this._majEtat(Bt(this._etat,e))}_majEtat(e){let t=this._etat;this._etat=e,t&&(t.moi.profil!==e.moi.profil||t.moi.membre_id!==e.moi.membre_id)&&(this._bandeau=qt(e.moi,e).bandeau),e.moi.profil===`ecran`?this._ecran.verifier(e):this._enfant&&this._ecran.oublier();let n=this._glisse;if(n&&t){let r=t.tickets.get(n.ticketId),i=e.tickets.get(n.ticketId);(!i||r&&i.version!==r.version)&&(this._glisser.annuler(),this._glisse=null,this.notifier({titre:F.erreurs.conflitVersion,texte:F.erreurs.glissementAnnule}))}this._apercu&&!e.tickets.has(this._apercu)&&(this._apercu=null,this.notifier({titre:F.erreurs.introuvable,texte:F.apercu.disparu})),this._attente&&!e.tickets.has(this._attente.ticket.id)&&(this._attente=null),this._confirmation&&!e.tickets.has(this._confirmation.id)&&(this._confirmation=null)}notifier(e){let t=++this._numeroNotification;this._notifications=[...this._notifications,{id:t,...e}],this._minuteriesNotifications.set(t,this.horloge.setTimeout(()=>this._fermerNotification(t),Xe))}_fermerNotification(e){let t=this._minuteriesNotifications.get(e);t!==void 0&&this.horloge.clearTimeout(t),this._minuteriesNotifications.delete(e),this._notifications=this._notifications.filter(t=>t.id!==e)}_fermerNotifications(){for(let e of this._minuteriesNotifications.values())this.horloge.clearTimeout(e);this._minuteriesNotifications.clear(),this._notifications.length&&(this._notifications=[])}_choisirEnfant(e){this._ecran.choisir(e),this._enfant=e,this._client&&(this._client.auNomDe=e);let t=this._etat;this._vue=Wt(t?Kt(t)?.id??null:null),this._courante=null}_retourSelecteur(){this._enfant=null,this._client&&(this._client.auNomDe=null),this._glisser.annuler(),this._glisse=null,this._apercu=null,this._attente=null,this._confirmation=null,this._menuVues=!1,this._fermerNotifications()}_etroit(){return this.narrow||this._largeurEtroite}_acteur(e){return $e(e.moi,this._enfant)}_actif(e,t){return this._etatClient===`abonne`&&e.protocole===1&&!et(t)}_contexte(e){let t=this._acteur(e);return{etat:{...e,tickets:Ln(e.tickets,this._deplacements.surcouches)},acteur:t,actif:this._actif(e,t),maintenant:this._maintenant,enEnvoi:this._deplacements.enEnvoi,glisse:this._glisse,etroit:this._etroit(),action:e=>this._agir(e)}}_ticketServeur(e){return this._etat?.tickets.get(e)}_agir(e){switch(e.type){case`apercu`:this._apercu=e.ticketId;return;case`vue`:this._vue=e.vue,this._courante=null;return;case`onglet-mobile`:this._onglet=e.statut;return}let t=this._ticketServeur(e.ticketId);if(!t||!this._client)return;let n=this._client;switch(e.type){case`prendre`:this._deplacements.action(t.id,()=>n.prendre(t));return;case`rendre`:this._deplacements.action(t.id,()=>n.rendre(t));return;case`valider`:this._deplacements.action(t.id,()=>n.valider(t));return;case`ecarter`:this._confirmation=t;return;case`deplacer`:this._demanderDeplacement(t,e.statut,void 0);return}}_demanderDeplacement(e,t,n){t===`en_attente`&&e.statut!==`en_attente`?this._attente={ticket:e,statut:t,ordre:n}:this._deplacements.deplacer({ticket:e,statut:t,ordre:n})}_validerAttente(e){let t=this._attente;this._attente=null,t&&this._deplacements.deplacer({...t,attente:e})}_confirmerEcart(){let e=this._confirmation;this._confirmation=null;let t=this._client;e&&t&&this._deplacements.action(e.id,()=>t.ecarter(e))}_zoneAutorisee(e,t){let n=this._etat,r=this._ticketServeur(e);if(!n||!r)return!1;let i=this._acteur(n);return this._actif(n,i)?t.statut===r.statut?W(i,r,r.statut):W(i,r,t.statut)&&!it(i,r,t.statut,n):!1}_deposer(e,t){let n=this._etat,r=this._ticketServeur(e);if(!t||!n||!r)return;let i=Ln(n.tickets,this._deplacements.surcouches),a=t.zone.statut,o,s=t.index;if(t.zone.onglet){if(a!==r.statut){this._demanderDeplacement(r,a,void 0);return}o=this._ticketsColonneAffichee(a).filter(e=>e.id!==r.id),s=o.length}else o=t.zone.cartes.map(e=>i.get(e.id)).filter(e=>e!==void 0&&e.id!==r.id);if(a===r.statut&&o.filter(e=>Vt(e,r)<0).length===s)return;let c=Bn(o.map(e=>e.ordre),s);this._demanderDeplacement(r,a,c)}_ticketsColonneAffichee(e){let t=this._etat,n=this._vue;return!t||!n?[]:Zt({...t,tickets:Ln(t.tickets,this._deplacements.surcouches)},n,this._maintenant).filter(t=>t.statut===e).sort(Vt)}_choisirOnglet(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(e.startsWith(`enr:`)){this._ouvrirVueEnregistree(e.slice(4));return}let r;r=e===`globale`?Y():e===`projet`?Ht(Z(t)[0]?.id??null):e===`mes-taches`&&n.membreId||n.membreId&&!n.ecranPartage?Ut(n.membreId):Wt(Kt(t)?.id??dn(t)[0]?.id??null),this._vue=r,this._courante=null}_ouvrirVueEnregistree(e){let t=this._etat,n=this._vuesEnregistrees.find(t=>t.id===e);t&&n&&(this._vue=En(n,t),this._vue.type===`projet`&&!this._vue.projets&&(this._vue={...this._vue,projets:Z(t)[0]?[Z(t)[0].id]:null}),this._courante=e,this._menuVues=!1)}async _sauverVues(e){let t=this._stockage,n=!1;if(await this._vuesPretes()&&t&&this._stockage===t){let r=e(this._vuesEnregistrees);this._vuesEnregistrees=r,n=await t.enregistrer(r)}return n||this.notifier({titre:F.erreurs.erreur,texte:F.vues.nonEnregistree}),n}async _enregistrerVue(e){let t=this._vue;if(!t)return null;if(!await this._vuesPretes())return F.vues.nonEnregistree;let n=Cn(e,this._vuesEnregistrees);if(n)return n;let r=Tn(e,t);return await this._sauverVues(e=>[...e,r]),this._courante=r.id,null}_epinglerVue(e){this._sauverVues(t=>t.map(t=>t.id===e?{...t,epinglee:!t.epinglee}:t))}_supprimerVue(e){this._courante===e&&(this._courante=null),this._sauverVues(t=>t.filter(t=>t.id!==e))}_bandeaux(e,t){let n=this.panel?.config?.version;return D`${n&&this.versionModule&&n!==this.versionModule?D`<div class="bandeau alerte" role="status">
          ${F.bandeaux.nouvelleVersion}
          <button type="button" class="bouton primaire" @click=${()=>location.reload()}>
            ${F.bandeaux.recharger}
          </button>
        </div>`:k}
    ${e.protocole===1?k:D`<div class="bandeau erreur" role="status">${F.bandeaux.protocole}</div>`}
    ${t.profil===`lecteur`?D`<div class="bandeau" role="status">${F.bandeaux.lectureSeule}</div>`:k}
    ${this._bandeau===`sans_membre`&&t.profil===`parent`&&!t.membreId?D`<div class="bandeau" role="status">${F.bandeaux.sansMembre}</div>`:k}`}_vueGlobale(e,t,n){let{etat:r}=e,i=t.regroupement===`projet`?$t(n,r):t.regroupement===`personne`?tn(n,r,{membres:X(t,r),garderVides:!1,complets:!0}):null;return D`<kf-barre-filtres
        .ctx=${e}
        .vue=${t}
        .compteur=${un(n.length,r.reglages)}
      ></kf-barre-filtres>
      <kf-tableau .ctx=${e} .tickets=${n} .couloirs=${i}></kf-tableau>`}_contenu(e,t){let n=Jt(e.etat,e.maintenant),r=Zt(e.etat,t,e.maintenant);return e.etroit?D`<kf-mobile
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
        .onglet=${this._onglet}
      ></kf-mobile>`:t.type===`projet`?D`<kf-vue-projet .ctx=${e} .vue=${t} .visibles=${n} .tickets=${r}></kf-vue-projet>`:t.type===`personne`?D`<kf-vue-personne
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
      ></kf-vue-personne>`:this._vueGlobale(e,t,r)}_dialogues(e){let t=this._apercu?e.etat.tickets.get(this._apercu):void 0;return D`${t?D`<kf-apercu .ctx=${e} .ticket=${t} .surFermer=${()=>this._apercu=null}></kf-apercu>`:k}
    ${this._attente?D`<kf-dialogue-attente
          .ticket=${this._attente.ticket}
          .aujourdhui=${pt(this._maintenant)}
          .surValider=${e=>this._validerAttente(e)}
          .surAnnuler=${()=>this._attente=null}
        ></kf-dialogue-attente>`:k}
    ${this._confirmation?D`<kf-confirmation
          .titreTicket=${this._confirmation.titre}
          .surConfirmer=${()=>this._confirmerEcart()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation>`:k}
    ${this._menuVues?D`<kf-menu-vues
          .vues=${this._vuesEnregistrees}
          .surEnregistrer=${e=>this._enregistrerVue(e)}
          .surOuvrir=${e=>this._ouvrirVueEnregistree(e)}
          .surEpingler=${e=>this._epinglerVue(e)}
          .surSupprimer=${e=>this._supprimerVue(e)}
          .surFermer=${()=>this._menuVues=!1}
        ></kf-menu-vues>`:k}`}_notificationsHtml(){return D`<kf-notifications
      .notifications=${this._notifications}
      .surFermer=${e=>this._fermerNotification(e)}
    ></kf-notifications>`}render(){let e=this._etroit(),t=this._etat,n=`panneau ${e?`etroit`:``} ${this._etatClient===`abonne`?``:`hors-ligne`}`;if(!t){let t=this._etatClient===`indisponible`?F.etat.nonCharge:this._etatClient===`session_expiree`?F.etat.sessionExpiree:F.etat.chargement;return D`<div class=${n}>
        <kf-entete .etroit=${e} .etatClient=${this._etatClient}></kf-entete>
        <p class="message-central" role="status">${t}</p>
        ${this._notificationsHtml()}
      </div>`}let r=this._contexte(t),i=r.acteur,a=t.moi.profil===`ecran`,o=this._enfant?t.membres.get(this._enfant)??null:null,s=a&&![...t.membres.values()].some(e=>e.role===`enfant`),c=a&&!this._enfant&&!s,l=s&&!this._enfant?Y():this._vue??Y();return D`<div class=${n}>
      <kf-entete
        .ctx=${r}
        .vue=${c?null:l}
        .epinglees=${this._vuesEnregistrees.filter(e=>e.epinglee)}
        .courante=${this._courante}
        .etatClient=${this._etatClient}
        .etroit=${e}
        .menuVues=${!a}
        .enfant=${o}
        .ecran=${a}
        .surOnglet=${e=>this._choisirOnglet(e)}
        .surRecherche=${e=>{this._vue&&={...this._vue,recherche:e}}}
        .surMenuVues=${()=>this._menuVues=!0}
        .surPasMoi=${()=>this._ecran.oublier()}
      ></kf-entete>
      ${this._bandeaux(t,i)}
      <div class="contenu">
        ${c?D`<kf-qui-es-tu .etat=${t} .surChoisir=${e=>this._choisirEnfant(e)}></kf-qui-es-tu>`:D`${s?D`<div class="bandeau alerte" role="status">${F.ecran.aucunEnfant}</div>`:k}
            ${this._contenu(r,l)}`}
      </div>
      ${c?k:this._dialogues(r)}
      ${this._notificationsHtml()}
      <div data-fantome></div>
    </div>`}};B(`kanban-familial-panel`,er);export{er as KanbanFamilialPanel,Xn as LARGEUR_ETROITE_PX,Yn as PROTOCOLE,Zn as lireVersionModule};