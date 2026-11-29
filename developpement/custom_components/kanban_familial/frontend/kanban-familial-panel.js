var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=/* @__PURE__ */ new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,h=globalThis,ee=h.trustedTypes,te=ee?ee.emptyScript:``,ne=h.reactiveElementPolyfillSupport,g=(e,t)=>e,_={toAttribute(e,t){switch(t){case Boolean:e=e?te:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},re=(e,t)=>!l(e,t),ie={attribute:!0,type:String,converter:_,reflect:!1,useDefault:!1,hasChanged:re};Symbol.metadata??=Symbol(`metadata`),h.litPropertyMetadata??=/* @__PURE__ */ new WeakMap;var v=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=ie){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??ie}static _$Ei(){if(this.hasOwnProperty(g(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(g(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(g(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=/* @__PURE__ */ new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=/* @__PURE__ */ new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=/* @__PURE__ */ new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=/* @__PURE__ */ new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?_:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?_:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??re)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=/* @__PURE__ */ new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=/* @__PURE__ */ new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=/* @__PURE__ */ new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};v.elementStyles=[],v.shadowRootOptions={mode:`open`},v[g(`elementProperties`)]=/* @__PURE__ */ new Map,v[g(`finalized`)]=/* @__PURE__ */ new Map,ne?.({ReactiveElement:v}),(h.reactiveElementVersions??=[]).push(`2.1.2`);var ae=globalThis,oe=e=>e,se=ae.trustedTypes,ce=se?se.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,le=`$lit$`,y=`lit$${Math.random().toFixed(9).slice(2)}$`,ue=`?`+y,de=`<${ue}>`,b=document,x=()=>b.createComment(``),S=e=>e===null||typeof e!=`object`&&typeof e!=`function`,fe=Array.isArray,pe=e=>fe(e)||typeof e?.[Symbol.iterator]==`function`,me=`[ 	
\f\r]`,C=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,he=/-->/g,ge=/>/g,w=RegExp(`>|${me}(?:([^\\s"'>=/]+)(${me}*=${me}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),_e=/'/g,ve=/"/g,ye=/^(?:script|style|textarea|title)$/i,T=(e=>(t,...n)=>({_$litType$:e,strings:t,values:n}))(1),E=Symbol.for(`lit-noChange`),D=Symbol.for(`lit-nothing`),be=/* @__PURE__ */ new WeakMap,O=b.createTreeWalker(b,129);function xe(e,t){if(!fe(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return ce===void 0?t:ce.createHTML(t)}var Se=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=C;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===C?c[1]===`!--`?o=he:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=w):(ye.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=w):o=ge:o===w?c[0]===`>`?(o=i??C,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?w:c[3]===`"`?ve:_e):o===ve||o===_e?o=w:o===he||o===ge?o=C:(o=w,i=void 0);let d=o===w&&e[t+1].startsWith(`/>`)?` `:``;a+=o===C?n+de:l>=0?(r.push(s),n.slice(0,l)+le+n.slice(l)+y+d):n+y+(l===-2?t:d)}return[xe(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},Ce=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=Se(t,n);if(this.el=e.createElement(l,r),O.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=O.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(le)){let t=u[o++],n=i.getAttribute(e).split(y),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?Te:r[1]===`?`?Ee:r[1]===`@`?De:j}),i.removeAttribute(e)}else e.startsWith(y)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(ye.test(i.tagName)){let e=i.textContent.split(y),t=e.length-1;if(t>0){i.textContent=se?se.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],x()),O.nextNode(),c.push({type:2,index:++a});i.append(e[t],x())}}}else if(i.nodeType===8){if(i.data===ue)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(y,e+1))!==-1;)c.push({type:7,index:a}),e+=y.length-1}}a++}}static createElement(e,t){let n=b.createElement(`template`);return n.innerHTML=e,n}};function k(e,t,n=e,r){if(t===E)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=S(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=k(e,i._$AS(e,t.values),i,r)),t}var we=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??b).importNode(t,!0);O.currentNode=r;let i=O.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new A(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new Oe(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=O.nextNode(),a++)}return O.currentNode=b,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},A=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=D,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=k(this,e,t),S(e)?e===D||e==null||e===``?(this._$AH!==D&&this._$AR(),this._$AH=D):e!==this._$AH&&e!==E&&this._(e):e._$litType$===void 0?e.nodeType===void 0?pe(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==D&&S(this._$AH)?this._$AA.nextSibling.data=e:this.T(b.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=Ce.createElement(xe(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new we(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=be.get(e.strings);return t===void 0&&be.set(e.strings,t=new Ce(e)),t}k(t){fe(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(x()),this.O(x()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=oe(e).nextSibling;oe(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},j=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=D,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(/* @__PURE__ */ new String),this.strings=n):this._$AH=D}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=k(this,e,t,0),a=!S(e)||e!==this._$AH&&e!==E,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=k(this,r[n+o],t,o),s===E&&(s=this._$AH[o]),a||=!S(s)||s!==this._$AH[o],s===D?e=D:e!==D&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===D?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},Te=class extends j{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===D?void 0:e}},Ee=class extends j{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==D)}},De=class extends j{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=k(this,e,t,0)??D)===E)return;let n=this._$AH,r=e===D&&n!==D||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==D&&(n===D||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Oe=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){k(this,e)}},ke={M:le,P:y,A:ue,C:1,L:Se,R:we,D:pe,V:k,I:A,H:j,N:Ee,U:De,B:Te,F:Oe};(0,ae.litHtmlPolyfillSupport)?.(Ce,A),(ae.litHtmlVersions??=[]).push(`3.3.3`);var Ae=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new A(t.insertBefore(x(),e),e,void 0,n??{})}return i._$AI(e),i},je=globalThis,M=class extends v{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ae(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return E}};M._$litElement$=!0,M.finalized=!0,je.litElementHydrateSupport?.({LitElement:M}),(0,je.litElementPolyfillSupport)?.({LitElement:M}),(je.litElementVersions??=[]).push(`4.2.2`);var N={setTimeout:(e,t)=>setTimeout(e,t),clearTimeout:e=>clearTimeout(e)},P={titre:`Kanban familial`,colonnes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`En attente`,fait:`Fait`},colonnesCourtes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`Attente`,fait:`Fait`},indications:{idee:`à valider`},vues:{globale:`Globale`,projet:`Par projet`,personne:`Par personne`,mesTaches:`Mes tâches`,menu:`Vues`,choisir:`Vue affichée`,enregistrer:`Enregistrer la vue actuelle…`,nom:`Nom de la vue`,valider:`Enregistrer`,ouvrir:`Ouvrir`,epingler:`Épingler`,desepingler:`Désépingler`,supprimer:`Supprimer`,aucune:`Aucune vue enregistrée.`,nomVide:`Donnez un nom à la vue.`,nomLong:`40 caractères au plus.`,tropDeVues:`20 vues au plus : supprimez-en une d'abord.`,nonEnregistree:`Vue non enregistrée.`,fermer:`Fermer`},filtres:{groupe:`Filtres`,projets:`Projets`,personnes:`Personnes`,toutLeMonde:`Tout le monde`,regrouper:`Regrouper`,aucun:`Aucun`,projet:`Projet`,personne:`Personne`,rechercher:`Rechercher un ticket`,afficher:`Afficher`,tousLesProjets:`Tous les projets`,couloirs:`Couloirs`,parPersonne:`Par personne`},carte:{prioritaire:`Prioritaire`,enRetard:`En retard`,aPrendre:`à prendre`,proposeePar:e=>`Proposée par ${e}`,ideeProposee:`Idée proposée`,relance:e=>`relance le ${e}`,faitLe:e=>`fait le ${e}`,avec:e=>`avec ${e}`,plus:e=>`+${e}`,projetInconnu:`Projet inconnu`,archive:`archivé`,envoi:`Envoi…`,ouvrir:e=>`${e} : ouvrir l'aperçu`},actions:{prendre:`Je m'en occupe`,prendreEcran:`C'est moi !`,rendre:`Je le rends`,rendreEcran:`Pas moi`,valider:`Valider`,ecarter:`Écarter`,go:`Go`,goLong:`Commencer`,fini:`Fini`,finiLong:`Marquer comme fait`,deplacerVers:`Déplacer vers…`,fermer:`Fermer`,annuler:`Annuler`},confirmation:{titre:`Écarter cette idée ?`,texte:`Elle sera archivée.`},attente:{titre:e=>`Mettre en attente : ${e}`,motif:`Motif`,exemple:`Plombier le 4 déc.`,relance:`Relancer le`,valider:`Mettre en attente`,motifObligatoire:`Le motif est obligatoire.`},apercu:{titre:`Aperçu du ticket`,projet:`Projet`,statut:`Statut`,assignes:`Responsables`,groupe:`Groupe`,priorite:`Priorité`,echeance:`Échéance`,attente:`En attente`,relance:`Relance`,etiquettes:`Étiquettes`,description:`Description`,creePar:e=>`Créé par ${e}`,creeLe:e=>`Créé le ${e}`,majLe:e=>`Modifié le ${e}`,faitLe:e=>`Fait le ${e}`,priorites:{basse:`Basse`,normale:`Normale`,haute:`Haute`},groupeAPrendre:e=>`${e} · à prendre`,personne:`Personne`,disparu:`Ce ticket n'est plus sur le tableau.`},personne:{aPrendre:e=>`À prendre par le groupe ${e}`,aPrendreAide:`Le premier qui clique en devient responsable.`,aValider:`À valider`,rienAValider:`Rien à valider.`,ideeDe:e=>/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Idée d'${e}`:`Idée de ${e}`,enCours:(e,t)=>`${e} en cours sur ${t}`,resume:(e,t,n)=>`${e} en cours · ${t} à faire · ${n} en attente`,aPrendreCouloir:e=>`${e} · à prendre`,sansResponsable:`Sans responsable`},projet:{onglets:`Projet affiché`,resume:(e,t)=>`${e} ticket${e>1?`s`:``} · ${t} idée${t>1?`s`:``} à valider`,avancement:`Avancement`,faits:(e,t)=>`${e} / ${t} faits`,aucun:`Aucun projet.`},mobile:{menu:`Menu de Home Assistant`,colonnes:`Colonnes`,vide:`Rien ici pour l'instant.`},compteur:(e,t)=>`${e} ticket${e>1?`s`:``} · Fait : ${t}`,faitsRecents:e=>`${e} derniers jours`,faitsTous:`tous`,indicationFait:e=>`${e} jours`,etat:{chargement:`Chargement du tableau…`,deconnecte:`Connexion perdue · reconnexion…`,indisponible:`Kanban indisponible`,nonCharge:`Le Kanban familial n'est pas chargé dans Home Assistant.`,sessionExpiree:`Session expirée : rechargez la page.`},bandeaux:{lectureSeule:`Lecture seule : votre compte n'est lié à aucun membre.`,sansMembre:`Vous n'êtes lié à aucun membre : « Mes tâches » n'est pas disponible.`,nouvelleVersion:`Une nouvelle version du Kanban est disponible.`,recharger:`Recharger`,protocole:`Version du serveur incompatible : rechargez la page.`},ecran:{quiEsTu:`Qui es-tu ?`,note:`Écran partagé : ce que tu fais ensuite est noté à ton nom.`,taches:e=>`${e} tâche${e>1?`s`:``}`,aucunEnfant:`Aucun enfant n'est encore enregistré. Un parent peut en ajouter dans les Paramètres.`,tuEs:e=>`Tu es ${e}`,pasMoi:`Ce n'est pas moi`},erreurs:{refusee:`Action refusée`,limite:`Limite atteinte`,conflitVersion:`Ticket modifié ailleurs`,conflitVersionTexte:`Ce ticket vient d'être modifié sur un autre écran. Il a été remis à jour : recommencez si besoin.`,impossible:`Action impossible`,introuvable:`Introuvable`,indisponible:`Kanban indisponible`,connexionPerdue:`Connexion perdue`,deplacementPerdu:`Le déplacement n'a pas été enregistré.`,actionPerdue:`L'action n'a pas été enregistrée.`,erreur:`Erreur`,inattendue:`Erreur inattendue.`,glissementAnnule:`Ce ticket vient d'être modifié sur un autre écran.`,limiteMessage:e=>`Limite atteinte : ${e} ticket${e>1?`s`:``} en cours au maximum.`},notifications:{fermer:`Fermer le message`,region:`Messages`}};function Me(e,t){if(e&&typeof e==`object`&&t in e)return e[t]}function Ne(e){return e&&typeof e==`object`&&`error`in e?e.error:void 0}function Pe(e){if(typeof e==`number`)return e;for(let t of[e,Ne(e)]){let e=Me(t,`code`);if(typeof e==`string`||typeof e==`number`)return e}}function Fe(e){for(let t of[e,Ne(e)]){let e=Me(t,`message`);if(typeof e==`string`&&e.trim())return e}}function Ie(e,t=!0){let n=Pe(e),r=Fe(e),i=P.erreurs;switch(n){case`unauthorized`:case`invalid_format`:return{titre:i.refusee,texte:r??i.inattendue};case`limite_en_cours`:return{titre:i.limite,texte:r??i.inattendue};case`version_conflict`:return{titre:i.conflitVersion,texte:i.conflitVersionTexte};case`conflict`:return{titre:i.impossible,texte:r??i.inattendue};case`not_found`:return{titre:i.introuvable,texte:r??i.inattendue};case`not_loaded`:return{titre:i.indisponible,texte:P.etat.nonCharge};case 3:return{titre:i.connexionPerdue,texte:t?i.deplacementPerdu:i.actionPerdue};default:return{titre:i.erreur,texte:r??i.inattendue}}}var Le=`kanban_familial`,Re=[1e3,2e3,5e3,1e4,3e4],ze=class{connexion;observateur;horloge;_etat=`arrete`;_desabonner=null;_generation=0;_essais=0;_minuterie=null;auNomDe=null;_surPret=()=>this._pret();_surDeconnecte=()=>this._deconnecte();_surErreurReconnexion=()=>this._sessionExpiree();constructor(e,t,n=N){this.connexion=e,this.observateur=t,this.horloge=n}get etat(){return this._etat}demarrer(){this._etat===`arrete`&&(this.connexion.addEventListener(`ready`,this._surPret),this.connexion.addEventListener(`disconnected`,this._surDeconnecte),this.connexion.addEventListener(`reconnect-error`,this._surErreurReconnexion),this._essais=0,this._abonner())}arreter(){if(this._etat===`arrete`)return;this.connexion.removeEventListener(`ready`,this._surPret),this.connexion.removeEventListener(`disconnected`,this._surDeconnecte),this.connexion.removeEventListener(`reconnect-error`,this._surErreurReconnexion),this._annulerMinuterie(),this._generation+=1;let e=this._desabonner;this._desabonner=null,e&&e().catch(()=>void 0),this._changerEtat(`arrete`)}_changerEtat(e){this._etat!==e&&(this._etat=e,this.observateur.surEtat(e))}async _abonner(){this._annulerMinuterie();let e=++this._generation;this._desabonner=null,this._etat!==`deconnecte`&&this._etat!==`indisponible`&&this._changerEtat(`connexion`);try{let t=await this.connexion.subscribeMessage(t=>{e===this._generation&&this._recevoir(t)},{type:`${Le}/subscribe`},{resubscribe:!1});if(e!==this._generation){t().catch(()=>void 0);return}this._desabonner=t}catch(t){if(e!==this._generation)return;let n=Pe(t);if(n===3){this._changerEtat(`deconnecte`);return}n===`not_loaded`&&this._changerEtat(`indisponible`),this._planifier()}}_recevoir(e){switch(e.type){case`instantane`:{let{type:t,...n}=e;this._essais=0,this.observateur.surInstantane(n),this._changerEtat(`abonne`);break}case`changements`:this.observateur.surChangements(e.changements),e.changements.some(e=>e.collection===`membre`)&&this._relireMoi();break;case`fin`:this._generation+=1,this._desabonner?.().catch(()=>void 0),this._desabonner=null,this._changerEtat(`indisponible`),this._planifier()}}async _relireMoi(){try{let e=await this.connexion.sendMessagePromise({type:`${Le}/tableau`});e?.moi&&this._etat!==`arrete`&&this.observateur.surMoi(e.moi)}catch{}}_planifier(){this._annulerMinuterie();let e=Re[Math.min(this._essais,Re.length-1)];this._essais+=1,this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this._abonner()},e)}_annulerMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}_pret(){this._etat!==`arrete`&&this._etat!==`session_expiree`&&(this._essais=0,this._abonner())}_deconnecte(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`deconnecte`))}_sessionExpiree(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`session_expiree`))}async commande(e,t){let n={type:`${Le}/${e}`,...t};this.auNomDe&&(n.au_nom_de=this.auNomDe);let r=await this.connexion.sendMessagePromise(n);return r?.ticket&&this.observateur.surTicket(r.ticket),r.ticket}deplacer(e,t,n,r){let i={ticket_id:e.id,version:e.version,statut:t};return n!==void 0&&(i.ordre=n),r!==void 0&&(i.attente=r),this.commande(`ticket/deplacer`,i)}prendre(e){return this.commande(`ticket/prendre`,{ticket_id:e.id,version:e.version})}rendre(e){return this.commande(`ticket/rendre`,{ticket_id:e.id,version:e.version})}valider(e){return this.commande(`ticket/valider`,{ticket_id:e.id,version:e.version})}ecarter(e){return this.commande(`ticket/ecarter`,{ticket_id:e.id,version:e.version})}},F={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Be=e=>(...t)=>({_$litDirective$:e,values:t}),Ve=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},{I:He}=ke,Ue=e=>e,We=e=>e.strings===void 0,Ge=()=>document.createComment(``),I=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new He(r.insertBefore(Ge(),i),r.insertBefore(Ge(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=Ue(e).nextSibling;Ue(r).insertBefore(e,i),e=t}}}return n},L=(e,t,n=e)=>(e._$AI(t,n),e),Ke={},qe=(e,t=Ke)=>e._$AH=t,Je=e=>e._$AH,Ye=e=>{e._$AR(),e._$AA.remove()},Xe=(e,t,n)=>{let r=/* @__PURE__ */ new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},R=Be(class extends Ve{constructor(e){if(super(e),e.type!==F.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=Je(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=L(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=L(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=L(i[d],a[m]),I(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=L(i[f],a[p]),I(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=Xe(o,p,m),u=Xe(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=I(e,i[d]);L(t,a[p]),c[p]=t}else c[p]=L(n,a[p]),I(e,i[d],n),i[t]=null;p++}else Ye(i[f]),f--}else Ye(i[d]),d++;for(;p<=m;){let t=I(e,c[m+1]);L(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&Ye(e)}return this.ut=o,qe(e,c),E}});function z(e,t){customElements.get(e)||customElements.define(e,t)}var B=class extends M{createRenderRoot(){return this}},Ze=8e3;z(`kf-notifications`,class extends B{static properties={notifications:{attribute:!1}};surFermer=()=>void 0;constructor(){super(),this.notifications=[]}render(){return T`<div class="notifications" role="alert" aria-live="assertive" aria-label=${P.notifications.region}>
      ${R(this.notifications,e=>e.id,e=>T`<div class="notification">
          <span class="texte"><strong>${e.titre}</strong><span>${e.texte}</span></span>
          <button
            type="button"
            class="bouton-icone"
            aria-label=${P.notifications.fermer}
            @click=${()=>this.surFermer(e.id)}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
            </svg>
          </button>
        </div>`)}
    </div>`}});var Qe=`important`,$e=` !`+Qe,V=Be(class extends Ve{constructor(e){if(super(e),e.type!==F.ATTRIBUTE||e.name!==`style`||e.strings?.length>2)throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.")}render(e){return Object.keys(e).reduce((t,n)=>{let r=e[n];return r==null?t:t+`${n=n.includes(`-`)?n:n.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g,`-$&`).toLowerCase()}:${r};`},``)}update(e,[t]){let{style:n}=e.element;if(this.ft===void 0)return this.ft=new Set(Object.keys(t)),this.render(t);for(let e of this.ft)t[e]??(this.ft.delete(e),e.includes(`-`)?n.removeProperty(e):n[e]=null);for(let e in t){let r=t[e];if(r!=null){this.ft.add(e);let t=typeof r==`string`&&r.endsWith($e);e.includes(`-`)||t?n.setProperty(e,t?r.slice(0,-11):r,t?Qe:``):n[e]=r}}return E}}),H=[`idee`,`a_faire`,`en_cours`,`en_attente`,`fait`];function et(e,t){return e.profil===`ecran`?t?{profil:`enfant`,membreId:t,ecranPartage:!0}:{profil:`ecran`,membreId:null,ecranPartage:!1}:{profil:e.profil,membreId:e.membre_id,ecranPartage:!1}}function tt(e){return e.profil===`lecteur`||e.profil===`ecran`}var nt=[`a_faire`,`en_cours`,`en_attente`,`fait`];function U(e,t,n){return e.profil===`parent`?!0:e.profil!==`enfant`||!e.membreId?!1:t.assignes.includes(e.membreId)&&nt.includes(t.statut)&&nt.includes(n)}function rt(e,t){let n=0;for(let r of e.tickets.values())r.statut===`en_cours`&&r.assignes.includes(t)&&(n+=1);return n}function it(e,t){return e.profil!==`enfant`||!e.membreId||!t.reglages.limite_en_cours_active?!1:rt(t,e.membreId)>=t.reglages.limite_en_cours}function at(e,t,n,r){return n!==`en_cours`||t.statut===`en_cours`?!1:it(e,r)}var ot=[`a_faire`,`en_cours`,`en_attente`];function st(e,t,n){if(e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId||!t.groupe||t.assignes.length>0||!ot.includes(t.statut))return!1;let r=n.groupes.get(t.groupe);return!(!r||!r.membres.includes(e.membreId)||t.statut===`en_cours`&&it(e,n))}function ct(e,t){return e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId?!1:t.groupe!==null&&t.pris_par===e.membreId&&t.assignes.length===1&&t.assignes[0]===e.membreId&&t.statut===`a_faire`}function W(e,t){return e.profil===`parent`&&t.statut===`idee`}var lt=W;function ut(e,t,n,r){return r.filter(r=>r!==t.statut&&U(e,t,r)&&!at(e,t,r,n))}var dt=3e5,ft=864e5,G=e=>String(e).padStart(2,`0`);function pt(e){return`${e.getFullYear()}-${G(e.getMonth()+1)}-${G(e.getDate())}`}function mt(e){return`${G(e.getHours())}:${G(e.getMinutes())}`}function ht(e){let[t,n,r]=e.split(`-`).map(Number);return new Date(t,(n??1)-1,r??1)}function gt(e,t){return Math.round((ht(t).getTime()-ht(e).getTime())/ft)}function _t(e,t){if(e.statut===`fait`||!e.echeance)return!1;let n=pt(t);return e.echeance.date<n?!0:e.echeance.date>n?!1:e.echeance.heure!==null&&e.echeance.heure<mt(t)}var vt=new Intl.DateTimeFormat(`fr-FR`,{weekday:`long`}),yt=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`short`}),bt=new Intl.DateTimeFormat(`fr-FR`,{day:`numeric`,month:`long`,year:`numeric`});function K(e){return yt.format(ht(e.slice(0,10)))}function xt(e){return yt.format(new Date(e))}function St(e){return bt.format(new Date(e))}function Ct(e,t){let n=gt(pt(t),e);return n===0?`aujourd'hui`:n===1?`demain`:n===-1?`hier`:n>1&&n<=6?vt.format(ht(e)):K(e)}function wt(e,t){let n=Ct(e.date,t);return e.heure?`${n} à ${e.heure}`:n}function Tt(e,t,n,r){if(!n||e.statut!==`fait`||!e.fait_le)return!1;let i=new Date(e.fait_le).getTime();return!Number.isNaN(i)&&t.getTime()-i>r*ft}var q={idee:`#7650c4`,a_faire:`#56636f`,en_cours:`#b56f00`,en_attente:`#c0375b`,fait:`#21804a`},Et=/^#[0-9a-fA-F]{6}$/;function J(e){return e&&Et.test(e)?e:`#8d99a6`}var Dt=o`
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
`;function Ot(e){if(e&&!e.open){if(typeof e.showModal==`function`)try{e.showModal();return}catch{}e.setAttribute(`open`,``)}}function kt(e){return e.target instanceof HTMLDialogElement}z(`kf-icone`,class extends B{static properties={icone:{type:String},repli:{type:String}};constructor(){super(),this.icone=``,this.repli=``}render(){return this.icone&&customElements.get(`ha-icon`)?T`<ha-icon .icon=${this.icone}></ha-icon>`:this.repli?T`<span aria-hidden="true">${this.repli}</span>`:D}});var At=/^(?:https:\/\/|\/local\/|\/api\/image\/)[^\s"'<>\\()]+$/;function jt(e){return e.trim().split(/\s+/).filter(Boolean).slice(0,2).map(e=>[...e][0]?.toUpperCase()??``).join(``)}z(`kf-avatar`,class extends B{static properties={membre:{attribute:!1},taille:{type:Number},pointille:{type:Boolean},texte:{type:String}};constructor(){super(),this.membre=null,this.taille=28,this.pointille=!1,this.texte=``}render(){let e=this.membre,t=`${this.taille}px`,n=`${Math.max(10,Math.round(this.taille*.38))}px`;if(!e)return T`<span
        class="avatar ${this.pointille?`pointille`:``}"
        style=${V({width:t,height:t,fontSize:n})}
        aria-hidden="true"
        >${this.texte}</span
      >`;let r=J(e.couleur),i=V({width:t,height:t,fontSize:n,background:`color-mix(in srgb, ${r} 22%, var(--kf-surface))`,boxShadow:`0 0 0 1.5px ${r}`,color:`var(--kf-texte)`}),a=e.avatar??``,o;return o=At.test(a)&&!a.split(/[?#]/)[0].split(`/`).includes(`..`)?T`<img src=${a} alt="" loading="lazy" />`:a.startsWith(`mdi:`)?T`<kf-icone .icone=${a} .repli=${jt(e.prenom)}></kf-icone>`:jt(e.prenom),T`<span class="avatar" style=${i} title=${e.prenom} aria-hidden="true"
      >${o}</span
    >`}}),z(`kf-apercu`,class extends B{static properties={ctx:{attribute:!1},ticket:{attribute:!1}};surFermer=()=>void 0;firstUpdated(){Ot(this.querySelector(`dialog`)),this.querySelector(`button.fermer`)?.focus()}_fermer=e=>{e?.preventDefault(),this.surFermer()};_actions(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket;if(!n)return D;let a=r.has(i.id),o=ut(t,i,e,H),s=t.ecranPartage,c=[];return st(t,i,e)&&c.push(T`<button
        type="button"
        class="bouton primaire"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`prendre`,ticketId:i.id})}
      >
        ${s?P.actions.prendreEcran:P.actions.prendre}
      </button>`),ct(t,i)&&c.push(T`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`rendre`,ticketId:i.id})}
      >
        ${s?P.actions.rendreEcran:P.actions.rendre}
      </button>`),W(t,i)&&c.push(T`<button
        type="button"
        class="bouton succes"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id})}
      >
        ${P.actions.valider}
      </button>`),lt(t,i)&&c.push(T`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
      >
        ${P.actions.ecarter}
      </button>`),T`${o.length?T`<div role="group" aria-label=${P.actions.deplacerVers} class="deplacer-vers">
            <span class="etiquette-filtre">${P.actions.deplacerVers}</span>
            <div class="groupe-puces">
              ${o.map(e=>T`<button
                  type="button"
                  class="puce"
                  data-statut=${e}
                  ?disabled=${a}
                  @click=${()=>this.ctx.action({type:`deplacer`,ticketId:i.id,statut:e})}
                >
                  <span class="pastille" style=${V({background:q[e]})}></span>${P.colonnes[e]}
                </button>`)}
            </div>
          </div>`:D}
      ${c.length?T`<div class="boutons" style="justify-content:flex-start">${c}</div>`:D}`}render(){let{etat:e,maintenant:t}=this.ctx,n=this.ticket,r=e.projets.get(n.projet),i=n.groupe?e.groupes.get(n.groupe):void 0,a=n.cree_par?e.membres.get(n.cree_par):void 0,o=_t(n,t);return T`<dialog
      aria-labelledby="kf-titre-apercu"
      @cancel=${this._fermer}
      @click=${e=>kt(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-apercu">${n.titre}</h2>
        <dl class="champs-apercu">
          <dt>${P.apercu.projet}</dt>
          <dd>
            <span class="pastille" style=${V({background:J(r?.couleur)})}></span>
            ${r?.nom??P.carte.projetInconnu}
          </dd>
          <dt>${P.apercu.statut}</dt>
          <dd>
            <span class="pastille" style=${V({background:q[n.statut]})}></span>
            ${P.colonnes[n.statut]}
          </dd>
          <dt>${n.assignes.length||!i?P.apercu.assignes:P.apercu.groupe}</dt>
          <dd class="assignes">
            ${n.assignes.length?n.assignes.map(t=>{let n=e.membres.get(t);return T`<span class="qui" style="font-size:14px"
                    ><kf-avatar .membre=${n} .taille=${24}></kf-avatar>${n?.prenom??`?`}</span
                  >`}):n.groupe?P.apercu.groupeAPrendre(i?.nom??n.groupe):P.apercu.personne}
          </dd>
          <dt>${P.apercu.priorite}</dt>
          <dd>
            ${P.apercu.priorites[n.priorite]}
            ${n.priorite===`haute`?T`<span class="prioritaire">${P.carte.prioritaire}</span>`:D}
          </dd>
          ${n.echeance?T`<dt>${P.apercu.echeance}</dt>
                <dd class=${o?`echeance en-retard`:``}>
                  ${wt(n.echeance,t)}
                  ${o?T`· ${P.carte.enRetard}`:D}
                </dd>`:D}
          ${n.attente?T`<dt>${P.apercu.attente}</dt>
                <dd>${n.attente.motif}</dd>
                ${n.attente.relance_le?T`<dt>${P.apercu.relance}</dt>
                      <dd>${K(n.attente.relance_le)}</dd>`:D}`:D}
          ${n.etiquettes.length?T`<dt>${P.apercu.etiquettes}</dt>
                <dd>${n.etiquettes.map(e=>T`<span class="groupe-a-prendre">${e}</span>`)}</dd>`:D}
        </dl>
        ${n.description?T`<div>
              <span class="etiquette-filtre">${P.apercu.description}</span>
              <div class="description">${n.description}</div>
            </div>`:D}
        <div class="historique">
          ${a?n.statut===`idee`?T`${P.carte.proposeePar(a.prenom)} · `:T`${P.apercu.creePar(a.prenom)} · `:D}
          ${P.apercu.creeLe(St(n.cree_le))} ·
          ${P.apercu.majLe(St(n.maj_le))}
          ${n.statut===`fait`&&n.fait_le?T` · ${P.apercu.faitLe(St(n.fait_le))}`:D}
        </div>
        ${this._actions()}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${P.actions.fermer}</button>
        </div>
      </div>
    </dialog>`}});function Mt(e){return new Map(e.map(e=>[e.id,e]))}function Nt(e){return{protocole:e.protocole,moi:e.moi,reglages:e.reglages,membres:Mt(e.membres),groupes:Mt(e.groupes),projets:Mt(e.projets),tickets:Mt(e.tickets),pierresTombales:/* @__PURE__ */ new Map}}function Pt(e,t){let n=e.tickets.get(t.id);if(t.archive_le)return n&&n.version>t.version?e:Ft(e,t.id,t.version);if(n&&n.version>=t.version)return e;let r=e.pierresTombales.get(t.id);if(r!==void 0&&r>=t.version)return e;let i=new Map(e.tickets);return i.set(t.id,t),{...e,tickets:i}}function Ft(e,t,n){let r=new Map(e.tickets);r.delete(t);let i=new Map(e.pierresTombales);return i.set(t,Math.max(n,i.get(t)??0)),{...e,tickets:r,pierresTombales:i}}function It(e,t,n){let r=new Map(e);return n===null?r.delete(t):r.set(t,n),r}function Lt(e,t){switch(t.collection){case`ticket`:{if(t.action===`supprime`)return t.id?Ft(e,t.id,1/0):e;let n=t.objet;return n?t.action===`archive`?Ft(e,n.id,n.version):Pt(e,n):e}case`membre`:case`groupe`:case`projet`:{let n=t.id??t.objet?.id;if(!n)return e;let r=t.action===`supprime`?null:t.objet;return t.collection===`membre`?{...e,membres:It(e.membres,n,r)}:t.collection===`groupe`?{...e,groupes:It(e.groupes,n,r)}:{...e,projets:It(e.projets,n,r)}}case`reglages`:return t.objet?{...e,reglages:t.objet}:e;default:return e}}function Rt(e,t){return t.reduce(Lt,e)}function zt(e,t){return{...e,moi:t}}function Bt(e,t){return e.ordre===t.ordre?e.cree_le===t.cree_le?e.id<t.id?-1:+(e.id>t.id):e.cree_le<t.cree_le?-1:1:e.ordre-t.ordre}function Y(e){return[...e].sort(Bt)}function X(){return{type:`globale`,projets:null,membres:null,groupe:null,regroupement:`aucun`,recherche:``}}function Vt(e){return{type:`projet`,projets:e?[e]:null,membres:null,groupe:null,regroupement:`personne`,recherche:``}}function Ht(e){return{type:`personne`,projets:null,membres:[e],groupe:null,regroupement:`personne`,recherche:``}}function Ut(e){return{type:`personne`,projets:null,membres:null,groupe:e,regroupement:`personne`,recherche:``}}function Wt(e,t){return e.type===`personne`&&e.groupe===null&&t.membreId!==null&&e.membres?.length===1&&e.membres[0]===t.membreId}function Gt(e){return e.groupes.get(`enfants`)??[...e.groupes.values()].find(e=>e.regle_auto===`enfant`)??null}function Kt(e,t){return e.profil===`ecran`?{vue:Ut(Gt(t)?.id??null),bandeau:null}:(e.profil===`parent`||e.profil===`enfant`)&&e.membre_id?{vue:Ht(e.membre_id),bandeau:null}:e.profil===`parent`?{vue:X(),bandeau:`sans_membre`}:{vue:X(),bandeau:`lecture`}}function qt(e,t){let{archiver_fait:n,archiver_fait_apres_jours:r}=e.reglages;return[...e.tickets.values()].filter(e=>!Tt(e,t,n,r))}function Jt(e){return e.normalize(`NFD`).replace(/[̀-ͯ]/g,``).toLowerCase().trim()}function Yt(e,t,n){return!!(e.assignes.some(e=>t.has(e))||e.assignes.length===0&&(e.groupe&&n.groupes.get(e.groupe)?.membres.some(e=>t.has(e))||e.statut===`idee`&&e.cree_par&&t.has(e.cree_par)))}function Z(e,t){return e.groupe?[...t.groupes.get(e.groupe)?.membres??[]]:e.membres}function Xt(e,t,n){let r=qt(e,n);if(t.projets){let e=new Set(t.projets);r=r.filter(t=>e.has(t.projet))}let i=Z(t,e);if(i){let n=new Set(i);r=r.filter(r=>Yt(r,n,e)||t.groupe!==null&&r.groupe===t.groupe)}let a=t.type===`globale`?Jt(t.recherche):``;return a&&(r=r.filter(e=>Jt([e.titre,...e.etiquettes].join(` `)).includes(a))),r}function Zt(e){let t=Object.fromEntries(H.map(e=>[e,[]]));for(let n of Y(e))t[n.statut].push(n);return t}function Qt(e,t){let n=[],r=/* @__PURE__ */ new Set;for(let i of t.projets.values()){let t=e.filter(e=>e.projet===i.id);t.forEach(e=>r.add(e.id)),t.length!==0&&n.push({cle:`projet:${i.id}`,type:`projet`,titre:i.nom,projet:i,archive:i.archive,tickets:Y(t)})}let i=e.filter(e=>!r.has(e.id));return i.length&&n.push({cle:`projet:?`,type:`sans`,titre:P.carte.projetInconnu,tickets:Y(i)}),n}function $t(e,t){return e.filter(e=>e.assignes.includes(t)||e.statut===`idee`&&e.assignes.length===0&&e.cree_par===t)}function en(e,t,n){let r=n.membres?new Set(n.membres):null,i=[],a=/* @__PURE__ */ new Set;for(let o of t.membres.values()){if(r&&!r.has(o.id))continue;let t=$t(e,o.id);t.forEach(e=>a.add(e.id)),(t.length!==0||n.garderVides)&&i.push({cle:`membre:${o.id}`,type:`membre`,titre:o.prenom,membre:o,tickets:Y(t)})}if(!n.complets)return i;let o=/* @__PURE__ */ new Map;for(let t of e)a.has(t.id)||t.assignes.length>0||!t.groupe||t.statut===`idee`||(o.set(t.groupe,[...o.get(t.groupe)??[],t]),a.add(t.id));let s=[...[...t.groupes.keys()].filter(e=>o.has(e)),...[...o.keys()].filter(e=>!t.groupes.has(e))];for(let e of s){let n=t.groupes.get(e),r=n?.nom??e;i.push({cle:`groupe:${e}`,type:`groupe`,titre:P.personne.aPrendreCouloir(r),groupe:n,tickets:Y(o.get(e)??[])})}let c=e.filter(e=>!a.has(e.id));return c.length&&i.push({cle:`sans`,type:`sans`,titre:P.personne.sansResponsable,tickets:Y(c)}),i}function tn(e,t){return Y(e.filter(e=>e.groupe===t&&e.assignes.length===0&&e.statut!==`idee`&&e.statut!==`fait`))}function nn(e,t,n){let r=new Set(Z(t,e)??[...e.membres.keys()]),i=[];for(let a of e.groupes.values()){if(!(t.groupe===a.id||a.membres.some(e=>r.has(e))))continue;let e=tn(n,a.id);e.length&&i.push({groupe:a,tickets:e})}return i}function rn(e,t){let n=e.membres.get(t);if(!n||n.role!==`enfant`||!e.reglages.limite_en_cours_active)return null;let r=rt(e,t),i=e.reglages.limite_en_cours;return{n:r,limite:i,atteint:r>=i}}function an(e,t){let n=e.filter(e=>e.assignes.includes(t)),r=e=>n.filter(t=>t.statut===e).length;return P.personne.resume(r(`en_cours`),r(`a_faire`),r(`en_attente`))}function on(e,t){let n=0;for(let r of e.tickets.values())(r.statut===`a_faire`||r.statut===`en_cours`)&&r.assignes.includes(t)&&(n+=1);return n}function sn(e){let t=e.filter(e=>e.statut!==`idee`);return{total:t.length,idees:e.length-t.length,faits:t.filter(e=>e.statut===`fait`).length}}function cn(e,t){return e.filter(e=>e.projet===t&&(e.statut===`a_faire`||e.statut===`en_cours`||e.statut===`en_attente`)).length}function ln(e,t){return P.compteur(e,t.archiver_fait?P.faitsRecents(t.archiver_fait_apres_jours):P.faitsTous)}function Q(e){return[...e.projets.values()].filter(e=>!e.archive)}function un(e){return[...e.groupes.values()].filter(e=>e.id!==`tout_le_monde`&&e.regle_auto!==`tous`)}function dn(e,t,n){let r=new Set(e??n);r.has(t)?r.delete(t):r.add(t);let i=n.filter(e=>r.has(e));return i.length===0||i.length===n.length?null:i}z(`kf-barre-filtres`,class extends B{static properties={ctx:{attribute:!1},vue:{attribute:!1},compteur:{type:String}};constructor(){super(),this.compteur=``}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=Q(e),n=t.map(e=>e.id),r=new Set(this.vue.projets??n),i=[...e.membres.values()],a=i.map(e=>e.id),o=this.vue.groupe===null?this.vue.membres:null,s=[[`aucun`,P.filtres.aucun],[`projet`,P.filtres.projet],[`personne`,P.filtres.personne]];return T`<div class="filtres" role="group" aria-label=${P.filtres.groupe}>
      <span class="etiquette-filtre">${P.filtres.projets}</span>
      <div class="groupe-puces">
        ${t.map(e=>T`<button
            type="button"
            class="puce"
            aria-pressed=${r.has(e.id)?`true`:`false`}
            @click=${()=>this._changer({projets:dn(this.vue.projets,e.id,n)})}
          >
            <span class="pastille" style=${V({background:J(e.couleur)})}></span>${e.nom}
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${P.filtres.personnes}</span>
      <div class="groupe-puces">
        <button
          type="button"
          class="puce"
          aria-pressed=${this.vue.groupe===null&&this.vue.membres===null?`true`:`false`}
          @click=${()=>this._changer({groupe:null,membres:null})}
        >
          ${P.filtres.toutLeMonde}
        </button>
        ${un(e).map(e=>T`<button
            type="button"
            class="puce"
            aria-pressed=${this.vue.groupe===e.id?`true`:`false`}
            @click=${()=>this._changer({groupe:e.id,membres:null})}
          >
            ${e.nom}
          </button>`)}
        ${i.map(e=>T`<button
            type="button"
            class="puce avatar-seul"
            aria-label=${e.prenom}
            title=${e.prenom}
            aria-pressed=${o?.includes(e.id)?`true`:`false`}
            @click=${()=>this._changer({groupe:null,membres:dn(o??[],e.id,a)??null})}
          >
            <kf-avatar .membre=${e} .taille=${32}></kf-avatar>
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${P.filtres.regrouper}</span>
      <div class="segment">
        ${s.map(([e,t])=>T`<button
            type="button"
            aria-pressed=${this.vue.regroupement===e?`true`:`false`}
            @click=${()=>this._changer({regroupement:e})}
          >
            ${t}
          </button>`)}
      </div>
      <span class="compteur">${this.compteur}</span>
    </div>`}}),z(`kf-confirmation`,class extends B{static properties={titreTicket:{type:String}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.titreTicket=``}firstUpdated(){Ot(this.querySelector(`dialog`)),this.querySelector(`button.annuler`)?.focus()}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){return T`<dialog
      role="alertdialog"
      aria-labelledby="kf-titre-confirmation"
      @cancel=${this._annuler}
      @click=${e=>kt(e)&&this._annuler()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-confirmation">${P.confirmation.titre}</h2>
        <p>${this.titreTicket}</p>
        <p>${P.confirmation.texte}</p>
        <div class="boutons">
          <button type="button" class="bouton annuler" @click=${this._annuler}>
            ${P.actions.annuler}
          </button>
          <button type="button" class="bouton primaire confirmer" @click=${()=>this.surConfirmer()}>
            ${P.actions.ecarter}
          </button>
        </div>
      </div>
    </dialog>`}}),z(`kf-dialogue-attente`,class extends B{static properties={ticket:{attribute:!1},aujourdhui:{type:String},_motif:{state:!0},_relance:{state:!0}};surValider=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.aujourdhui=``,this._motif=``,this._relance=``}firstUpdated(){Ot(this.querySelector(`dialog`)),this.querySelector(`input[name=motif]`)?.focus()}_valider(e){e.preventDefault();let t=this._motif.trim();!t||t.length>200||this.surValider({motif:t,relance_le:this._relance||null})}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){let e=this._motif.trim().length===0;return T`<dialog
      aria-labelledby="kf-titre-attente"
      @cancel=${this._annuler}
      @click=${e=>kt(e)&&this._annuler()}
    >
      <form class="dialogue" method="dialog" @submit=${this._valider}>
        <h2 id="kf-titre-attente">${P.attente.titre(this.ticket.titre)}</h2>
        <label>
          ${P.attente.motif}
          <input
            name="motif"
            type="text"
            required
            maxlength=${200}
            placeholder=${P.attente.exemple}
            .value=${this._motif}
            @input=${e=>this._motif=e.target.value}
          />
        </label>
        <label>
          ${P.attente.relance}
          <input
            name="relance"
            type="date"
            min=${this.aujourdhui}
            .value=${this._relance}
            @input=${e=>this._relance=e.target.value}
          />
        </label>
        <div class="boutons">
          <button type="button" class="bouton" @click=${this._annuler}>${P.actions.annuler}</button>
          <button type="submit" class="bouton primaire" ?disabled=${e}>${P.attente.valider}</button>
        </div>
      </form>
    </dialog>`}});var fn=Be(class extends Ve{constructor(e){if(super(e),e.type!==F.PROPERTY&&e.type!==F.ATTRIBUTE&&e.type!==F.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!We(e))throw Error("`live` bindings can only contain a single expression")}render(e){return e}update(e,[t]){if(t===E||t===D)return t;let n=e.element,r=e.name;if(e.type===F.PROPERTY){if(t===n[r])return E}else if(e.type===F.BOOLEAN_ATTRIBUTE){if(!!t===n.hasAttribute(r))return E}else if(e.type===F.ATTRIBUTE&&n.getAttribute(r)===t+``)return E;return qe(e),t}});function pn(e){switch(e){case`deconnecte`:return P.etat.deconnecte;case`indisponible`:return P.etat.indisponible;case`session_expiree`:return P.etat.sessionExpiree;default:return``}}var mn=T`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"></path>
</svg>`,hn=T`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`;z(`kf-entete`,class extends B{static properties={ctx:{attribute:!1},vue:{attribute:!1},epinglees:{attribute:!1},courante:{attribute:!1},etatClient:{type:String},etroit:{type:Boolean},menuVues:{type:Boolean},enfant:{attribute:!1},ecran:{type:Boolean}};surOnglet=()=>void 0;surRecherche=()=>void 0;surMenuVues=()=>void 0;surPasMoi=()=>void 0;constructor(){super(),this.ctx=null,this.vue=null,this.epinglees=[],this.courante=null,this.etatClient=`arrete`,this.etroit=!1,this.menuVues=!1,this.enfant=null,this.ecran=!1}_menuHA(){this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}_indicateur(){return T`<span class="puce-etat" role="status" aria-live="polite">${pn(this.etatClient)}</span>`}_choixCourant(){return this.vue?this.courante?`enr:${this.courante}`:this.ctx&&Wt(this.vue,this.ctx.acteur)?`mes-taches`:this.vue.type:``}_qui(){return this.enfant?T`<span class="qui"
        ><kf-avatar .membre=${this.enfant} .taille=${36}></kf-avatar>${P.ecran.tuEs(this.enfant.prenom)}</span
      >
      <button type="button" class="bouton" @click=${()=>this.surPasMoi()}>${P.ecran.pasMoi}</button>`:D}_etroit(){let e=this._choixCourant(),t=this.ctx?.acteur,n=t?.membreId?this.ctx?.etat.membres.get(t.membreId):void 0,r=[...t?.membreId?[[`mes-taches`,P.vues.mesTaches]]:[],[`globale`,P.vues.globale],[`projet`,P.vues.projet],[`personne`,P.vues.personne],...this.epinglees.map(e=>[`enr:${e.id}`,e.nom])];return T`<header class="entete">
      <button type="button" class="bouton-icone" aria-label=${P.mobile.menu} @click=${this._menuHA}>
        ${mn}
      </button>
      <h1>${P.titre}</h1>
      ${this._indicateur()}
      ${n&&!this.enfant?T`<kf-avatar .membre=${n} .taille=${36}></kf-avatar>`:D}
      ${this.vue&&(!this.ecran||this.enfant)?T`<select
            class="liste-vues"
            aria-label=${P.vues.choisir}
            .value=${fn(e)}
            @change=${e=>this.surOnglet(e.target.value)}
          >
            ${r.map(([t,n])=>T`<option value=${t} ?selected=${t===e}>${n}</option>`)}
          </select>`:D}
      ${this.menuVues?T`<button type="button" class="bouton petit" @click=${()=>this.surMenuVues()}>
            ${P.vues.menu}
          </button>`:D}
      ${this._qui()}
    </header>`}render(){if(this.etroit)return this._etroit();let e=this.vue,t=[[`globale`,P.vues.globale],[`projet`,P.vues.projet],[`personne`,P.vues.personne]],n=e&&!(this.ecran&&!this.enfant);return T`<header class="entete">
      <h1>${P.titre}</h1>
      ${n?T`<nav class="onglets-vues" aria-label=${P.vues.menu}>
            ${t.map(([t,n])=>T`<button
                type="button"
                aria-current=${!this.courante&&e?.type===t?`page`:`false`}
                @click=${()=>this.surOnglet(t)}
              >
                ${n}
              </button>`)}
            ${this.epinglees.map(e=>T`<button
                type="button"
                data-vue=${e.id}
                aria-current=${this.courante===e.id?`page`:`false`}
                @click=${()=>this.surOnglet(`enr:${e.id}`)}
              >
                ${e.nom}
              </button>`)}
          </nav>`:D}
      ${this._indicateur()}
      <span class="espace"></span>
      ${e?.type===`globale`?T`<label class="recherche">
            ${hn}
            <input
              type="search"
              placeholder=${P.filtres.rechercher}
              aria-label=${P.filtres.rechercher}
              .value=${e.recherche}
              @input=${e=>this.surRecherche(e.target.value)}
            />
          </label>`:D}
      ${this.menuVues?T`<button type="button" class="bouton" aria-haspopup="dialog" @click=${()=>this.surMenuVues()}>
            ${P.vues.menu}
          </button>`:D}
      ${this._qui()}
    </header>`}});var gn=`kanban_familial_vues`,_n=1e4,vn=Symbol(`expiration`),yn=[`globale`,`projet`,`personne`],bn=[`aucun`,`projet`,`personne`],xn=e=>e===null||Array.isArray(e)&&e.every(e=>typeof e==`string`);function Sn(e){if(!e||typeof e!=`object`)return null;let t=e;return typeof t.id!=`string`||!t.id||typeof t.nom!=`string`||t.nom.trim().length===0||t.nom.length>40||!yn.includes(t.type)||!bn.includes(t.regroupement)||!xn(t.projets)||!xn(t.membres)||t.groupe!==null&&typeof t.groupe!=`string`||typeof t.epinglee!=`boolean`?null:{id:t.id,nom:t.nom,type:t.type,projets:t.projets,membres:t.membres,groupe:t.groupe,regroupement:t.regroupement,epinglee:t.epinglee}}function Cn(e){if(!e||typeof e!=`object`)return[];let t=e;if(t.version!==1||!Array.isArray(t.vues))return[];let n=[];for(let e of t.vues){let t=Sn(e);if(t&&!n.some(e=>e.id===t.id)&&n.push(t),n.length>=20)break}return n}function wn(e){return{version:1,vues:[...e]}}function Tn(e,t){if(t.length>=20)return P.vues.tropDeVues;let n=e.trim();return n?n.length>40?P.vues.nomLong:null:P.vues.nomVide}function En(){try{if(typeof crypto<`u`&&typeof crypto.randomUUID==`function`)return crypto.randomUUID()}catch{}return`vue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}function Dn(e,t){return{id:En(),nom:e.trim(),type:t.type,projets:t.projets?[...t.projets]:null,membres:t.membres?[...t.membres]:null,groupe:t.groupe,regroupement:t.regroupement,epinglee:!1}}function On(e,t){let n=e.projets?.filter(e=>t.projets.has(e))??null,r=e.membres?.filter(e=>t.membres.has(e))??null,i=e.groupe&&t.groupes.has(e.groupe)?e.groupe:null;return{type:e.type,projets:n&&n.length?n:null,membres:r&&r.length?r:null,groupe:i,regroupement:e.regroupement,recherche:``}}var kn=class{connexion;stockageLocal;horloge;delai;_local=!1;_charge=!1;constructor(e,t,n=N,r=_n){this.connexion=e,this.stockageLocal=t,this.horloge=n,this.delai=r}get local(){return this._local}get charge(){return this._charge}async charger(){if(this.connexion){let e=null;try{let t=new Promise(t=>{e=this.horloge.setTimeout(()=>t(vn),this.delai)}),n=await Promise.race([this.connexion.sendMessagePromise({type:`frontend/get_user_data`,key:gn}),t]);return n===vn?(console.warn(`Kanban familial : vues non lues (délai dépassé)`),null):(this._local=!1,this._charge=!0,Cn(n?.value))}catch(e){if(Pe(e)!==`unknown_command`)return console.warn(`Kanban familial : vues non lues`,e),null;console.warn(`Kanban familial : vues lues dans localStorage`,e)}finally{e!==null&&this.horloge.clearTimeout(e)}}return this._local=!0,this._charge=!0,this._chargerLocal()}async enregistrer(e){if(!this._charge)return!1;let t=wn(e);if(!this._local&&this.connexion)try{return await this.connexion.sendMessagePromise({type:`frontend/set_user_data`,key:gn,value:t}),!0}catch(e){return console.warn(`Kanban familial : vues non enregistrées`,e),!1}try{return this.stockageLocal?(this.stockageLocal.setItem(gn,JSON.stringify(t)),!0):!1}catch{return!1}}_chargerLocal(){try{let e=this.stockageLocal?.getItem(gn);return e?Cn(JSON.parse(e)):[]}catch{return[]}}};z(`kf-menu-vues`,class extends B{static properties={vues:{attribute:!1},_nom:{state:!0},_erreur:{state:!0}};surEnregistrer=async()=>null;surOuvrir=()=>void 0;surEpingler=async()=>null;surSupprimer=async()=>null;surFermer=()=>void 0;constructor(){super(),this.vues=[],this._nom=``,this._erreur=``}firstUpdated(){Ot(this.querySelector(`dialog`)),this.querySelector(`input[name=nom]`)?.focus()}_fermer=e=>{e?.preventDefault(),this.surFermer()};async _enregistrer(e){e.preventDefault();let t=await this.surEnregistrer(this._nom);this._erreur=t??``,t||(this._nom=``)}async _agir(e,t){let n=await e(t);this._erreur=n??``}render(){return T`<dialog
      aria-labelledby="kf-titre-vues"
      @cancel=${this._fermer}
      @click=${e=>kt(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-vues">${P.vues.menu}</h2>
        <form @submit=${this._enregistrer} style="display:flex;flex-direction:column;gap:8px">
          <label>
            ${P.vues.enregistrer}
            <input
              name="nom"
              type="text"
              maxlength=${50}
              placeholder=${P.vues.nom}
              aria-label=${P.vues.nom}
              .value=${this._nom}
              @input=${e=>this._nom=e.target.value}
            />
          </label>
          ${this._erreur?T`<span class="erreur" role="alert">${this._erreur}</span>`:D}
          <div class="boutons">
            <button type="submit" class="bouton primaire">${P.vues.valider}</button>
          </div>
        </form>
        ${this.vues.length===0?T`<p class="mention">${P.vues.aucune}</p>`:T`<ul class="liste-vues-enregistrees">
              ${this.vues.map(e=>T`<li data-vue=${e.id}>
                  <span class="nom">${e.nom}</span>
                  <button type="button" class="bouton petit ouvrir" @click=${()=>this.surOuvrir(e.id)}>
                    ${P.vues.ouvrir}
                  </button>
                  <button type="button" class="bouton petit epingler" @click=${()=>this._agir(this.surEpingler,e.id)}>
                    ${e.epinglee?P.vues.desepingler:P.vues.epingler}
                  </button>
                  <button type="button" class="bouton petit supprimer" @click=${()=>this._agir(this.surSupprimer,e.id)}>
                    ${P.vues.supprimer}
                  </button>
                </li>`)}
            </ul>`}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${P.vues.fermer}</button>
        </div>
      </div>
    </dialog>`}});var An=T`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="2" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
  <rect x="7" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
</svg>`,jn=T`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="1.5" y="2.5" width="9" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="none"></rect>
  <path d="M1.5 5h9M4 1v3M8 1v3" stroke="currentColor" stroke-width="1.3"></path>
</svg>`,Mn=T`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <path d="M6 1l5 9H1z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"></path>
  <path d="M6 5v2.2M6 8.6v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path>
</svg>`;z(`kf-carte`,class extends B{static properties={ctx:{attribute:!1},ticket:{attribute:!1},couloir:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean},prendre:{type:Boolean},fixe:{type:Boolean}};constructor(){super(),this.couloir=``,this.membreCouloir=null,this.perso=!1,this.prendre=!1,this.fixe=!1}_action(e,t){t.stopPropagation(),this.ctx.action({type:e,ticketId:this.ticket.id})}_ouvrir(){this.ctx.action({type:`apercu`,ticketId:this.ticket.id})}_surClic(e){e.target.closest(`button`)||this.querySelector(`[data-glisser]`)||this._ouvrir()}_surTouche(e){e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),this._ouvrir())}_avatars(){let{etat:e}=this.ctx,t=this.ticket;if(t.assignes.length===0)return t.groupe?T`<span class="groupe-a-prendre">${e.groupes.get(t.groupe)?.nom??t.groupe} · ${P.carte.aPrendre}</span>`:D;let n=t.assignes.slice(0,3),r=t.assignes.length-n.length,i=t.assignes.map(t=>e.membres.get(t)?.prenom??`?`).join(`, `);return T`<span class="avatars" title=${i}>
      ${n.map(t=>{let n=e.membres.get(t);return n?T`<kf-avatar .membre=${n} .taille=${28}></kf-avatar>`:D})}
      ${r>0?T`<span class="plus">${P.carte.plus(r)}</span>`:D}
      <span class="visuellement-cache">${i}</span>
    </span>`}_echeance(){let e=this.ticket,{maintenant:t}=this.ctx;if(e.statut===`fait`)return e.fait_le?T`<span class="echeance">${P.carte.faitLe(xt(e.fait_le))}</span>`:D;if(!e.echeance)return D;if(_t(e,t)){let t=`${K(e.echeance.date)}${e.echeance.heure?` à ${e.echeance.heure}`:``}`;return T`<span class="echeance en-retard">${Mn}${P.carte.enRetard} · ${t}</span>`}return T`<span class="echeance">${jn}${wt(e.echeance,t)}</span>`}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r,glisse:i}=this.ctx,a=this.ticket,o=e.projets.get(a.projet),s=r.has(a.id),c=!this.fixe&&n&&!s&&!i&&U(t,a,a.statut),l=a.statut===`idee`,u=[`carte`,l?`idee`:``,a.statut===`fait`?`faite`:``,s?`envoi`:``,i?.ticketId===a.id?`source`:``].filter(Boolean).join(` `),d=a.cree_par?e.membres.get(a.cree_par):void 0,f=this.membreCouloir===null?[]:a.assignes.filter(e=>e!==this.membreCouloir).map(t=>e.membres.get(t)?.prenom).filter(e=>!!e),p=!n||s,m=t.ecranPartage,h=l&&W(t,a),ee=this.perso&&ct(t,a),te=this.prendre&&st(t,a,e),ne=l&&a.assignes.length===0?D:this._avatars(),g=this._echeance(),_=ne===D&&g===D?null:T`${ne} ${g}`;return T`<article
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
        <span class="pastille" style=${V({background:J(o?.couleur)})}></span>
        ${o?.nom??P.carte.projetInconnu}
        ${a.priorite===`haute`?T`<span class="prioritaire">${P.carte.prioritaire}</span>`:D}
      </span>
      <span class="titre">${a.titre}</span>
      ${a.statut===`en_attente`&&a.attente?T`<span class="attente"
            >${An}<span
              >${a.attente.motif}${a.attente.relance_le?` · ${P.carte.relance(K(a.attente.relance_le))}`:``}</span
            ></span
          >`:D}
      ${l?T`<span class="mention">
            ${d?T`<kf-avatar .membre=${d} .taille=${24}></kf-avatar>
                  ${P.carte.proposeePar(d.prenom)}`:P.carte.ideeProposee}
          </span>`:D}
      ${_?T`<span class="pied">${_}</span>`:D}
      ${f.length?T`<span class="mention">${P.carte.avec(f.join(`, `))}</span>`:D}
      ${h||ee||te?T`<span class="actions-carte">
            ${h?T`<button
                    type="button"
                    class="bouton succes petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`valider`,e)}
                  >
                    ${P.actions.valider}
                  </button>
                  <button
                    type="button"
                    class="bouton petit"
                    ?disabled=${p}
                    @click=${e=>this._action(`ecarter`,e)}
                  >
                    ${P.actions.ecarter}
                  </button>`:D}
            ${ee?T`<button
                  type="button"
                  class="bouton petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`rendre`,e)}
                >
                  ${m?P.actions.rendreEcran:P.actions.rendre}
                </button>`:D}
            ${te?T`<button
                  type="button"
                  class="bouton primaire petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`prendre`,e)}
                >
                  ${m?P.actions.prendreEcran:P.actions.prendre}
                </button>`:D}
          </span>`:D}
    </article>`}}),z(`kf-a-prendre`,class extends B{static properties={ctx:{attribute:!1},groupe:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.tickets=[]}render(){let e=P.personne.aPrendre(this.groupe.nom);return T`<section class="bloc" aria-label=${e}>
      <div>
        <h2>${e}</h2>
        <span class="aide">${P.personne.aPrendreAide}</span>
      </div>
      <div class="liste">
        ${R(this.tickets,e=>e.id,e=>T`<kf-carte
            .ctx=${this.ctx}
            .ticket=${e}
            .couloir=${`prendre:${this.groupe.id}`}
            .prendre=${!0}
            .fixe=${!0}
          ></kf-carte>`)}
      </div>
    </section>`}}),z(`kf-a-valider`,class extends B{static properties={ctx:{attribute:!1},idees:{attribute:!1}};constructor(){super(),this.idees=[]}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=Y(this.idees);return T`<section class="bloc a-valider" aria-labelledby="kf-titre-a-valider">
      <div class="tete-colonne">
        <h2 id="kf-titre-a-valider">${P.personne.aValider}</h2>
        <span class="nombre">${i.length}</span>
      </div>
      ${i.length===0?T`<span class="aide">${P.personne.rienAValider}</span>`:D}
      ${R(i,e=>e.id,i=>{let a=i.cree_par?e.membres.get(i.cree_par):void 0,o=!n||r.has(i.id)||!W(t,i);return T`<div class="ligne-valider" data-ticket=${i.id}>
            <kf-avatar .membre=${a} .taille=${36}></kf-avatar>
            <button
              type="button"
              class="texte"
              style="border:0;background:none;padding:0;text-align:left"
              @click=${()=>this.ctx.action({type:`apercu`,ticketId:i.id})}
            >
              <span class="genre"
                >${a?P.personne.ideeDe(a.prenom):P.carte.ideeProposee}</span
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
              ${P.actions.valider}
            </button>
            <button
              type="button"
              class="bouton petit"
              ?disabled=${o}
              @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
            >
              ${P.actions.ecarter}
            </button>
            </span>
          </div>`})}
    </section>`}}),z(`kf-colonne`,class extends B{static properties={ctx:{attribute:!1},statut:{type:String},tickets:{attribute:!1},zone:{type:String},couloir:{type:String},cellule:{type:Boolean},indication:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean}};constructor(){super(),this.tickets=[],this.zone=``,this.couloir=``,this.cellule=!1,this.indication=``,this.membreCouloir=null,this.perso=!1}render(){let{ctx:e,statut:t,tickets:n}=this,r=e.glisse,i=!!r?.zonesInterdites.has(this.zone),a=r?.cible?.zoneId===this.zone,o=null,s=!1;if(a&&r?.cible){let e=n.filter(e=>e.id!==r.ticketId);r.cible.index>=e.length?s=!0:o=e[r.cible.index].id}let c=P.colonnes[t],l=t===`en_cours`&&e.actif&&it(e.acteur,e.etat);return T`<section
      class=${[`colonne`,this.cellule?`cellule`:``,i?`interdite`:``,a?`survolee`:``].filter(Boolean).join(` `)}
      aria-label=${c}
      data-zone=${this.zone}
      data-statut=${t}
      data-couloir=${this.couloir}
      data-defile
    >
      ${this.cellule?D:T`<div class="tete-colonne">
            <span
              class="pastille grande"
              style=${V({background:q[t]})}
            ></span>
            <h2>${c}</h2>
            <span class="nombre">${n.length}</span>
            ${this.indication?T`<span class="indication">${this.indication}</span>`:D}
          </div>`}
      ${l?T`<span class="message-limite" role="note"
            >${P.erreurs.limiteMessage(e.etat.reglages.limite_en_cours)}</span
          >`:D}
      ${R(n,e=>`${this.couloir}:${e.id}`,t=>T`${o===t.id?T`<div class="emplacement" aria-hidden="true"></div>`:D}
          <kf-carte
            .ctx=${e}
            .ticket=${t}
            .couloir=${this.couloir}
            .membreCouloir=${this.membreCouloir}
            .perso=${this.perso}
          ></kf-carte>`)}
      ${s?T`<div class="emplacement" aria-hidden="true"></div>`:D}
    </section>`}});function Nn(e,t){return t===`idee`?P.indications.idee:t===`fait`&&e.etat.reglages.archiver_fait?P.indicationFait(e.etat.reglages.archiver_fait_apres_jours):``}z(`kf-tableau`,class extends B{static properties={ctx:{attribute:!1},tickets:{attribute:!1},couloirs:{attribute:!1},statuts:{attribute:!1}};constructor(){super(),this.tickets=[],this.couloirs=null,this.statuts=H}_teteCouloir(e){if(e.type===`membre`&&e.membre){let t=e.membre?rn(this.ctx.etat,e.membre.id):null;return T`<div class="tete-couloir" role="rowheader">
        <span class="nom"><kf-avatar .membre=${e.membre} .taille=${32}></kf-avatar>${e.titre}</span>
        ${t?T`<span class="badge-en-cours ${t.atteint?`atteint`:``}"
              >${P.personne.enCours(t.n,t.limite)}</span
            >`:D}
      </div>`}return e.type===`groupe`?T`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><kf-avatar .pointille=${!0} .texte=${jt(e.groupe?.nom??`?`)} .taille=${32}></kf-avatar
          >${e.titre}</span
        >
      </div>`:e.type===`projet`&&e.projet?T`<div class="tete-couloir" role="rowheader">
        <span class="nom"
          ><span class="pastille grande" style=${V({background:J(e.projet.couleur)})}></span
          >${e.titre}</span
        >
        ${e.archive?T`<span class="mention">${P.carte.archive}</span>`:D}
      </div>`:T`<div class="tete-couloir" role="rowheader"><span class="nom">${e.titre}</span></div>`}_colonnes(){let e=Zt(this.tickets);return T`<div class="defile-horizontal" data-defile>
      <div class="grille" style=${V({gridTemplateColumns:`repeat(${this.statuts.length}, minmax(180px, 1fr))`})}>
        ${this.statuts.map(t=>T`<kf-colonne
            .ctx=${this.ctx}
            .statut=${t}
            .tickets=${e[t]}
            .zone=${`:${t}`}
            .couloir=${``}
            .indication=${Nn(this.ctx,t)}
          ></kf-colonne>`)}
      </div>
    </div>`}render(){if(!this.couloirs)return this._colonnes();let e=Zt([...new Map(this.couloirs.flatMap(e=>e.tickets.map(e=>[e.id,e]))).values()]),t=this.ctx.acteur;return T`<div class="defile-horizontal" data-defile>
      <div
        class="couloirs"
        role="table"
        aria-label=${P.filtres.couloirs}
        style=${V({gridTemplateColumns:`130px repeat(${this.statuts.length}, minmax(150px, 1fr))`})}
      >
        <div class="tete-colonnes" role="row">
          <span role="columnheader"></span>
          ${this.statuts.map(t=>T`<span role="columnheader"
              ><span class="pastille grande" style=${V({background:q[t]})}></span
              >${P.colonnes[t]}<span class="nombre">${e[t].length}</span></span
            >`)}
        </div>
        ${R(this.couloirs,e=>e.cle,e=>{let n=Zt(e.tickets),r=e.type===`membre`?e.membre?.id??null:null;return T`<div class="couloir" role="row" aria-label=${e.titre}>
              ${this._teteCouloir(e)}
              ${this.statuts.map(i=>T`<kf-colonne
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
    </div>`}});function Pn(e,t){let{etat:n,acteur:r}=e,i=[...n.membres.values()],a=i.map(e=>e.id),o=Wt(t,r),s=t.groupe===null?t.membres:null,c=t=>e.action({type:`vue`,vue:t});return T`<div class="filtres" role="group" aria-label=${P.filtres.afficher}>
    <span class="etiquette-filtre">${P.filtres.afficher}</span>
    <div class="groupe-puces">
      ${r.membreId?T`<button
            type="button"
            class="puce"
            aria-pressed=${o?`true`:`false`}
            @click=${()=>c(Ht(r.membreId))}
          >
            ${P.vues.mesTaches}
          </button>`:D}
      ${un(n).map(e=>T`<button
          type="button"
          class="puce"
          aria-pressed=${t.groupe===e.id?`true`:`false`}
          @click=${()=>c(Ut(e.id))}
        >
          ${e.nom}
        </button>`)}
      <span class="separateur"></span>
      ${i.map(e=>T`<button
          type="button"
          class="puce"
          aria-pressed=${!o&&s?.includes(e.id)?`true`:`false`}
          @click=${()=>{let n=dn(o?[]:s??[],e.id,a);c({...t,groupe:null,membres:n??a})}}
        >
          <kf-avatar .membre=${e} .taille=${28}></kf-avatar>${e.prenom}
        </button>`)}
    </div>
    <span class="compteur">${P.filtres.tousLesProjets}</span>
  </div>`}z(`kf-vue-personne`,class extends B{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.visibles=[],this.tickets=[]}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r}=e,i=Wt(t,r),a=Z(t,n)??[...n.membres.keys()],o=en(this.tickets,n,{membres:a,garderVides:!0,complets:!1}),s=this.visibles.filter(e=>e.statut===`idee`);return T`${Pn(e,t)}
      ${i&&r.membreId?T`<div class="titre-mes-taches">
            <h2>${P.vues.mesTaches}</h2>
            <span class="mention">${an(this.visibles,r.membreId)}</span>
          </div>`:D}
      ${i&&r.profil===`parent`?T`<kf-a-valider .ctx=${e} .idees=${s}></kf-a-valider>`:D}
      ${nn(n,t,this.visibles).map(t=>T`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`)}
      <kf-tableau .ctx=${e} .tickets=${this.tickets} .couloirs=${o}></kf-tableau>`}});var Fn=T`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M4 3l9 5-9 5z" fill="currentColor"></path>
</svg>`,In=T`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 8.5l3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;function Ln(e){return e?H.filter(e=>e!==`idee`):[...H]}z(`kf-mobile`,class extends B{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1},onglet:{type:String}};constructor(){super(),this.visibles=[],this.tickets=[],this.onglet=`en_cours`}_boutonRapide(e){let{acteur:t,etat:n,actif:r,enEnvoi:i}=this.ctx;if(!t.membreId||!e.assignes.includes(t.membreId))return D;let a=!r||i.has(e.id);return e.statut===`a_faire`&&U(t,e,`en_cours`)&&!at(t,e,`en_cours`,n)?T`<button
        type="button"
        class="bouton-rapide go"
        aria-label=${`${P.actions.goLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`en_cours`})}
      >
        ${Fn}${P.actions.go}
      </button>`:e.statut===`en_cours`&&U(t,e,`fait`)?T`<button
        type="button"
        class="bouton-rapide fini"
        aria-label=${`${P.actions.finiLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`fait`})}
      >
        ${In}${P.actions.fini}
      </button>`:D}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r,glisse:i}=e,a=Wt(t,r),o=Ln(a),s=o.includes(this.onglet)?this.onglet:o[0],c=Zt(this.tickets),l=c[s],u=`mobile:${s}`,d=null,f=!1;if(i?.cible?.zoneId===u){let e=l.filter(e=>e.id!==i.ticketId);i.cible.index>=e.length?f=!0:d=e[i.cible.index].id}let p=this.visibles.filter(e=>e.statut===`idee`),m=t.projets?.[0]??null;return T`${t.type===`personne`&&!a?Pn(e,t):D}
      ${t.type===`projet`?T`<div class="onglets-projets" role="tablist" aria-label=${P.projet.onglets}>
            ${Q(n).map(n=>T`<button
                type="button"
                role="tab"
                aria-selected=${n.id===m?`true`:`false`}
                @click=${()=>e.action({type:`vue`,vue:{...t,projets:[n.id]}})}
              >
                <span class="pastille" style=${V({background:J(n.couleur)})}></span>${n.nom}
                <span class="nombre-ouverts">${cn(this.visibles,n.id)}</span>
              </button>`)}
          </div>`:D}
      ${a&&r.profil===`parent`?T`<kf-a-valider .ctx=${e} .idees=${p}></kf-a-valider>`:D}
      ${t.type===`personne`?nn(n,t,this.visibles).map(t=>T`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`):D}
      ${a&&r.membreId?T`<div class="titre-mes-taches">
            <h2>${P.vues.mesTaches}</h2>
            <span class="mention">${an(this.visibles,r.membreId)}</span>
          </div>`:D}
      <div class="onglets-colonnes" role="tablist" aria-label=${P.mobile.colonnes}>
        ${o.map(t=>{let n=`onglet:${t}`;return T`<button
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
              ><span class="pastille" style=${V({background:q[t]})}></span>
              ${P.colonnesCourtes[t]}</span
            >
            <span class="nombre">${c[t].length}</span>
          </button>`})}
      </div>
      <div
        class="liste-mobile"
        role="tabpanel"
        aria-label=${P.colonnes[s]}
        data-zone=${u}
        data-statut=${s}
        data-couloir=""
      >
        ${R(l,e=>e.id,t=>T`${d===t.id?T`<div class="emplacement" aria-hidden="true"></div>`:D}
            <div class="ligne-mobile">
              <kf-carte .ctx=${e} .ticket=${t} .perso=${!0}></kf-carte>
              ${this._boutonRapide(t)}
            </div>`)}
        ${f?T`<div class="emplacement" aria-hidden="true"></div>`:D}
        ${l.length===0?T`<div class="vide">${P.mobile.vide}</div>`:D}
      </div>`}}),z(`kf-qui-es-tu`,class extends B{static properties={etat:{attribute:!1}};surChoisir=()=>void 0;render(){let e=[...this.etat.membres.values()].filter(e=>e.role===`enfant`);return e.length===0?T`<div class="bandeau alerte" role="status">${P.ecran.aucunEnfant}</div>`:T`<section class="qui-es-tu" aria-labelledby="kf-titre-qui">
      <h1 id="kf-titre-qui">${P.ecran.quiEsTu}</h1>
      <div class="enfants">
        ${e.map(e=>T`<button type="button" class="bouton-enfant" data-membre=${e.id} @click=${()=>this.surChoisir(e.id)}>
            <kf-avatar .membre=${e} .taille=${128}></kf-avatar>
            <span class="prenom">${e.prenom}</span>
            <span class="taches">${P.ecran.taches(on(this.etat,e.id))}</span>
          </button>`)}
      </div>
      <span class="note-ecran">${P.ecran.note}</span>
    </section>`}}),z(`kf-vue-projet`,class extends B{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.visibles=[],this.tickets=[]}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=Q(e),n=this.vue.projets?.[0]??null,r=n?e.projets.get(n):void 0;if(!r)return T`<p class="message-central">${P.projet.aucun}</p>`;let i=sn(this.tickets),a=i.total?Math.round(i.faits/i.total*100):0,o=J(r.couleur),s=this.vue.regroupement===`personne`?en(this.tickets,e,{membres:Z(this.vue,e),garderVides:!1,complets:!0}):null;return T`<div class="onglets-projets" role="tablist" aria-label=${P.projet.onglets}>
        ${t.map(e=>T`<button
            type="button"
            role="tab"
            aria-selected=${e.id===n?`true`:`false`}
            @click=${()=>this._changer({projets:[e.id]})}
          >
            <span class="pastille" style=${V({background:J(e.couleur)})}></span>${e.nom}
            <span class="nombre-ouverts">${cn(this.visibles,e.id)}</span>
          </button>`)}
      </div>
      <div class="entete-projet">
        <span class="icone-projet" style=${V({background:o})}
          ><kf-icone .icone=${r.icone} .repli=${[...r.nom][0]??``}></kf-icone
        ></span>
        <div>
          <h2>${r.nom}${r.archive?T` <span class="mention">${P.carte.archive}</span>`:D}</h2>
          <span class="mention">${P.projet.resume(i.total,i.idees)}</span>
        </div>
        <div class="avancement">
          <span class="mention">${P.projet.avancement} · ${P.projet.faits(i.faits,i.total)}</span>
          <span
            class="barre"
            role="progressbar"
            aria-label=${P.projet.avancement}
            aria-valuemin="0"
            aria-valuemax=${i.total}
            aria-valuenow=${i.faits}
            ><span style=${V({width:`${a}%`})}></span
          ></span>
        </div>
        <span class="espace"></span>
        <span class="etiquette-filtre">${P.filtres.couloirs}</span>
        <div class="segment">
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`false`:`true`}
            @click=${()=>this._changer({regroupement:`aucun`})}
          >
            ${P.filtres.aucun}
          </button>
          <button
            type="button"
            aria-pressed=${this.vue.regroupement===`personne`?`true`:`false`}
            @click=${()=>this._changer({regroupement:`personne`})}
          >
            ${P.filtres.parPersonne}
          </button>
        </div>
      </div>
      <kf-tableau .ctx=${this.ctx} .tickets=${this.tickets} .couloirs=${s}></kf-tableau>`}});var Rn=class{envoyer;notifier;changement;_surcouches=/* @__PURE__ */ new Map;_enEnvoi=/* @__PURE__ */ new Set;constructor(e,t,n){this.envoyer=e,this.notifier=t,this.changement=n}get surcouches(){return this._surcouches}get enEnvoi(){return this._enEnvoi}async deplacer(e){let t=e.ticket.id;return!this._enEnvoi.has(t)&&(this._surcouches.set(t,{statut:e.statut,ordre:e.ordre??2**53-1}),this._executer(t,()=>this.envoyer(e),!0))}action(e,t){return this._enEnvoi.has(e)?Promise.resolve(!1):this._executer(e,t,!1)}annulerSurcouches(){this._surcouches.size!==0&&(this._surcouches.clear(),this.changement())}async _executer(e,t,n){this._enEnvoi.add(e),this.changement();let r=!1,i=null;try{await t(),r=!0}catch(e){i=e}return this._surcouches.delete(e),this._enEnvoi.delete(e),this.changement(),r||this.notifier(Ie(i,n)),r}};function zn(e,t){if(t.size===0)return e;let n=new Map(e);for(let[e,r]of t){let t=n.get(e);t&&n.set(e,{...t,statut:r.statut,ordre:r.ordre})}return n}var Bn=12e4,Vn=class{surRetour;horloge;delai;_enfant=null;_minuterie=null;constructor(e,t=N,n=Bn){this.surRetour=e,this.horloge=t,this.delai=n}get enfantChoisi(){return this._enfant}choisir(e){this._enfant=e,this.activite()}oublier(){this._arreterMinuterie(),this._enfant!==null&&(this._enfant=null,this.surRetour())}activite(){this._enfant!==null&&(this._arreterMinuterie(),this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this.oublier()},this.delai))}verifier(e){if(this._enfant===null)return;let t=e.membres.get(this._enfant);t&&t.role===`enfant`||this.oublier()}arreter(){this._arreterMinuterie()}_arreterMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}};function Hn(e,t){if(e.length===0)return;let n=Math.max(0,Math.min(t,e.length));return n===0?e[0]-1:n===e.length?e[e.length-1]+1:(e[n-1]+e[n])/2}var Un=(e,t,n)=>t>=e.left&&t<=e.right&&n>=e.top&&n<=e.bottom;function Wn(e,t){if(e.onglet)return e.cartes.length;let n=e.cartes.findIndex(e=>t<(e.rect.top+e.rect.bottom)/2);return n===-1?e.cartes.length:n}function Gn(e,t,n,r){let i=[...e].sort((e,t)=>Number(!!t.onglet)-Number(!!e.onglet)).find(e=>Un(e.rect,t,n));return!i||!i.autorisee||!i.onglet&&i.couloir!==r?null:{zone:i,index:Wn(i,n)}}var $={nom:`repos`},Kn=(e,t,n,r)=>Math.hypot(n-e,r-t);function qn(e,t){switch(e.nom){case`repos`:return t.type===`bas`?t.pointeur===`doigt`?{etat:{nom:`arme_doigt`,x0:t.x,y0:t.y},effet:`armer_minuterie`}:{etat:{nom:`arme_souris`,x0:t.x,y0:t.y},effet:`aucun`}:{etat:e,effet:`aucun`};case`arme_souris`:return t.type===`deplace`?Kn(e.x0,e.y0,t.x,t.y)>4?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`demarrer`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:$,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`};case`arme_doigt`:return t.type===`minuterie`?{etat:{nom:`glisse`,x:e.x0,y:e.y0},effet:`demarrer`}:t.type===`deplace`?Kn(e.x0,e.y0,t.x,t.y)>8?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:$,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:$,effet:`abandon`}:{etat:e,effet:`aucun`};case`glisse`:return t.type===`deplace`?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`suivre`}:t.type===`haut`?{etat:$,effet:`deposer`}:t.type===`echap`||t.type===`annule`?{etat:$,effet:`retour`}:{etat:e,effet:`aucun`}}}var Jn=12,Yn=e=>({left:e.left,top:e.top,right:e.right,bottom:e.bottom}),Xn=class{hote;options;_etat=$;_ticket=null;_couloir=``;_carte=null;_pointeurId=null;_minuterie=null;_zones=[];_fantome=null;_decalage={x:0,y:0};_dernier={x:0,y:0};_defilement=null;_animation=null;_clicIgnore=null;_ticketClicIgnore=null;constructor(e,t){this.hote=e,this.options=t,e.addController(this)}get ticketGlisse(){return this._etat.nom===`glisse`?this._ticket:null}hostConnected(){this.hote.addEventListener(`pointerdown`,this._surBas),this.hote.addEventListener(`touchstart`,this._surToucher,{passive:!1}),this.hote.addEventListener(`touchmove`,this._surToucher,{passive:!1})}hostDisconnected(){this.hote.removeEventListener(`pointerdown`,this._surBas),this.hote.removeEventListener(`touchstart`,this._surToucher),this.hote.removeEventListener(`touchmove`,this._surToucher),this.annuler(),this._finIgnorerClic()}annuler(){this._etat.nom!==`repos`&&this._appliquer({type:`annule`})}_surBas=e=>{if(this._etat.nom!==`repos`||e.pointerType===`mouse`&&e.button!==0)return;let t=e.composedPath(),n=null;for(let e of t)if(e instanceof HTMLElement){if(e.matches(`button, a, input, select, textarea, [data-sans-glisser]`))return;if(e.dataset.carte!==void 0){n=e;break}}if(!n||!n.hasAttribute(`data-glisser`)||!n.dataset.ticket)return;this._ticket=n.dataset.ticket,this._couloir=n.dataset.couloir??``,this._carte=n,this._pointeurId=e.pointerId;let r=e.pointerType===`touch`?`doigt`:e.pointerType===`pen`?`stylet`:`souris`;this._dernier={x:e.clientX,y:e.clientY},this._ecouter(!0),this._appliquer({type:`bas`,x:e.clientX,y:e.clientY,pointeur:r})};_surDeplace=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`deplace`,x:e.clientX,y:e.clientY}))};_surHaut=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`haut`,x:e.clientX,y:e.clientY}))};_surAnnule=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&this._appliquer({type:`annule`})};_surTouche=e=>{e.key===`Escape`&&this._appliquer({type:`echap`})};_surToucher=e=>{this._etat.nom===`glisse`&&e.cancelable&&e.preventDefault()};_avalerClic=e=>{let t=this._ticketClicIgnore;e.composedPath().some(e=>e instanceof HTMLElement&&e.dataset.carte!==void 0&&e.dataset.ticket===t)&&(e.stopPropagation(),e.preventDefault(),this._finIgnorerClic())};_ignorerProchainClic(e){this._finIgnorerClic(),this._ticketClicIgnore=e,window.addEventListener(`click`,this._avalerClic,{capture:!0}),this._clicIgnore=setTimeout(()=>this._finIgnorerClic(),400)}_finIgnorerClic(){window.removeEventListener(`click`,this._avalerClic,{capture:!0}),this._ticketClicIgnore=null,this._clicIgnore!==null&&(clearTimeout(this._clicIgnore),this._clicIgnore=null)}_surMenu=e=>{this._etat.nom!==`repos`&&e.preventDefault()};_ecouter(e){let t=e?`addEventListener`:`removeEventListener`;window[t](`pointermove`,this._surDeplace),window[t](`pointerup`,this._surHaut),window[t](`pointercancel`,this._surAnnule),window[t](`keydown`,this._surTouche),window[t](`contextmenu`,this._surMenu)}_appliquer(e){let{etat:t,effet:n}=qn(this._etat,e);this._etat=t;let r=this._ticket;switch(n){case`armer_minuterie`:this._minuterie=setTimeout(()=>{this._minuterie=null,this._appliquer({type:`minuterie`})},300);break;case`demarrer`:this._demarrer();break;case`suivre`:this._suivre();break;case`clic`:this._terminer(),r&&this.options.surClic(r);break;case`deposer`:{let e=Gn(this._zones,this._dernier.x,this._dernier.y,this._couloir);this._terminer(),r&&this.options.surDepot(r,e);break}case`retour`:case`abandon`:this._terminer()}}_relever(){let e=this.options.racine(),t=this._ticket;this._zones=!e||!t?[]:[...e.querySelectorAll(`[data-zone]`)].map(e=>{let n={statut:e.dataset.statut,couloir:e.dataset.couloir??``,onglet:e.hasAttribute(`data-onglet`)};return{id:e.dataset.zone??``,...n,autorisee:this.options.autorisee(t,n),rect:Yn(e.getBoundingClientRect()),cartes:[...e.querySelectorAll(`[data-carte]`)].filter(e=>e.dataset.ticket!==t).map(e=>({id:e.dataset.ticket??``,rect:Yn(e.getBoundingClientRect())}))}})}_demarrer(){let e=this._carte;if(!e||!this._ticket)return;this._relever();let t=e.getBoundingClientRect();this._decalage={x:this._dernier.x-t.left,y:this._dernier.y-t.top};try{this._pointeurId!==null&&e.setPointerCapture(this._pointeurId)}catch{}let n=e.cloneNode(!0);if(n.removeAttribute(`data-carte`),n.removeAttribute(`data-glisser`),n.removeAttribute(`tabindex`),n.removeAttribute(`id`),n.classList.add(`fantome`),n.setAttribute(`aria-hidden`,`true`),Object.assign(n.style,{position:`fixed`,left:`0px`,top:`0px`,width:`${t.width}px`,pointerEvents:`none`,zIndex:`1000`}),(this.options.racine()?.querySelector(`[data-fantome]`)??null??e.parentElement)?.appendChild(n),this._fantome=n,this._placerFantome(),typeof navigator<`u`&&typeof navigator.vibrate==`function`)try{navigator.vibrate(15)}catch{}this.options.surDebut(this._ticket,this._couloir,this._zones.filter(e=>!e.autorisee||!e.onglet&&e.couloir!==this._couloir).map(e=>e.id)),this._suivre()}_placerFantome(){if(!this._fantome)return;let e=this._dernier.x-this._decalage.x,t=this._dernier.y-this._decalage.y;this._fantome.style.transform=`translate(${e}px, ${t}px) rotate(1.5deg)`}_suivre(){this._placerFantome();let e=Gn(this._zones,this._dernier.x,this._dernier.y,this._couloir);this.options.surSurvol(e?{zoneId:e.zone.id,index:e.index}:null),this._preparerDefilement()}_preparerDefilement(){let e=this.options.racine(),{x:t,y:n}=this._dernier;if(this._defilement=null,e){for(let r of e.querySelectorAll(`[data-defile]`)){let e=r.getBoundingClientRect();if(t<e.left||t>e.right||n<e.top||n>e.bottom)continue;let i=0,a=0;if(r.scrollWidth>r.clientWidth&&(t<e.left+48?i=-12:t>e.right-48&&(i=Jn)),r.scrollHeight>r.clientHeight&&(n<e.top+48?a=-12:n>e.bottom-48&&(a=Jn)),i||a){this._defilement={el:r,dx:i,dy:a};break}}this._defilement&&this._animation===null&&typeof requestAnimationFrame==`function`&&(this._animation=requestAnimationFrame(this._defiler))}}_defiler=()=>{this._animation=null;let e=this._defilement;e&&this._etat.nom===`glisse`&&(e.el.scrollBy(e.dx,e.dy),this._relever(),this._suivre())};_terminer(){let e=this._fantome!==null;if(this._minuterie!==null&&(clearTimeout(this._minuterie),this._minuterie=null),this._animation!==null&&typeof cancelAnimationFrame==`function`&&cancelAnimationFrame(this._animation),this._animation=null,this._defilement=null,this._ecouter(!1),this._fantome?.remove(),this._fantome=null,this._carte&&this._pointeurId!==null)try{this._carte.releasePointerCapture(this._pointeurId)}catch{}this._carte=null,this._pointeurId=null,this._zones=[],this._etat=$,e&&(this._ticket&&this._ignorerProchainClic(this._ticket),this.options.surFin()),this._ticket=null}},Zn=1,Qn=700;function $n(e){try{return new URL(e).searchParams.get(`v`)}catch{return null}}var er=$n(import.meta.url);function tr(){try{return typeof localStorage>`u`?null:localStorage}catch{return null}}var nr=class extends M{static styles=Dt;static properties={narrow:{type:Boolean},panel:{attribute:!1},route:{attribute:!1},_etat:{state:!0},_etatClient:{state:!0},_vue:{state:!0},_bandeau:{state:!0},_courante:{state:!0},_notifications:{state:!0},_apercu:{state:!0},_attente:{state:!0},_confirmation:{state:!0},_menuVues:{state:!0},_vuesEnregistrees:{state:!0},_enfant:{state:!0},_maintenant:{state:!0},_onglet:{state:!0},_glisse:{state:!0},_largeurEtroite:{state:!0}};versionModule=er;horloge=N;_hass;_connexion=null;_client=null;_stockage=null;_chargementVues=Promise.resolve();_intervalle=null;_observateurTaille=null;_numeroNotification=0;_minuteriesNotifications=/* @__PURE__ */ new Map;_ecran;_deplacements;_glisser;constructor(){if(super(),Object.prototype.hasOwnProperty.call(this,`hass`)){let e=this.hass;delete this.hass,this._hass=e}this.narrow=!1,this.panel=void 0,this.route=void 0,this._etat=null,this._etatClient=`arrete`,this._vue=null,this._bandeau=null,this._courante=null,this._notifications=[],this._apercu=null,this._attente=null,this._confirmation=null,this._menuVues=!1,this._vuesEnregistrees=[],this._enfant=null,this._maintenant=/* @__PURE__ */ new Date,this._onglet=`en_cours`,this._glisse=null,this._largeurEtroite=!1,this._ecran=new Vn(()=>this._retourSelecteur(),{setTimeout:(e,t)=>this.horloge.setTimeout(e,t),clearTimeout:e=>this.horloge.clearTimeout(e)}),this._deplacements=new Rn(e=>this._exigerClient().deplacer(e.ticket,e.statut,e.ordre,e.attente),e=>this.notifier(e),()=>this.requestUpdate()),this._glisser=new Xn(this,{racine:()=>this.renderRoot,autorisee:(e,t)=>this._zoneAutorisee(e,t),surDebut:(e,t,n)=>{this._glisse={ticketId:e,couloir:t,zonesInterdites:new Set(n),cible:null}},surSurvol:e=>{let t=this._glisse;!t||t.cible?.zoneId===e?.zoneId&&t.cible?.index===e?.index||(this._glisse={...t,cible:e})},surDepot:(e,t)=>this._deposer(e,t),surFin:()=>{this._glisse=null},surClic:e=>{this._apercu=e}})}get hass(){return this._hass}set hass(e){this._hass=e,(e?.connection??null)!==this._connexion&&this.isConnected&&this._demarrerClient()}connectedCallback(){super.connectedCallback(),this._demarrerClient(),this._intervalle=setInterval(()=>{this._maintenant=/* @__PURE__ */ new Date},dt);for(let e of[`pointerdown`,`keydown`,`wheel`,`touchstart`])this.addEventListener(e,this._surActivite,{passive:!0,capture:!0});typeof ResizeObserver<`u`&&(this._observateurTaille=new ResizeObserver(e=>{let t=e[0]?.contentRect.width??0;t>0&&(this._largeurEtroite=t<700)}),this._observateurTaille.observe(this))}disconnectedCallback(){super.disconnectedCallback(),this._arreterClient(),this._ecran.oublier(),this._ecran.arreter(),this._fermerNotifications(),this._intervalle!==null&&clearInterval(this._intervalle),this._intervalle=null;for(let e of[`pointerdown`,`keydown`,`wheel`,`touchstart`])this.removeEventListener(e,this._surActivite,{capture:!0});this._observateurTaille?.disconnect(),this._observateurTaille=null}_surActivite=()=>{this._ecran.activite()};_exigerClient(){if(!this._client)throw{code:3,message:P.erreurs.connexionPerdue};return this._client}_arreterClient(){this._connexion?.removeEventListener(`ready`,this._surPret),this._client?.arreter(),this._client=null,this._connexion=null}_demarrerClient(){let e=this._hass?.connection??null;if(e===this._connexion&&this._client||(this._arreterClient(),!e))return;this._connexion=e;let t={surEtat:e=>this._surEtatClient(e),surInstantane:e=>this._surInstantane(e),surChangements:e=>this._surChangements(e),surMoi:e=>this._surMoi(e),surTicket:e=>this._majEtat(Pt(this._exigerEtat(),e))};this._client=new ze(e,t,this.horloge),this._client.auNomDe=this._enfant,this._client.demarrer(),this._stockage=new kn(e,tr(),this.horloge),e.addEventListener(`ready`,this._surPret),this._chargerVues()}_surPret=()=>{this._chargerVues()};_chargerVues(){let e=this._stockage;e&&(this._chargementVues=this._chargementVues.then(async()=>{let t=await e.charger();this._stockage===e&&t&&(this._vuesEnregistrees=t)}))}async _vuesPretes(){return await this._chargementVues,this._stockage&&!this._stockage.charge&&(this._chargerVues(),await this._chargementVues),this._stockage?.charge??!1}_exigerEtat(){if(!this._etat)throw Error(`état absent`);return this._etat}_surEtatClient(e){this._etatClient=e,(e===`deconnecte`||e===`indisponible`||e===`session_expiree`)&&(this._deplacements.annulerSurcouches(),this._glisser.annuler(),this._attente=null,this._confirmation=null)}_surInstantane(e){let t=this._etat===null,n=Nt(e);if(t||this._vue===null){let e=Kt(n.moi,n);this._vue=e.vue,this._bandeau=e.bandeau}this._majEtat(n)}_surChangements(e){this._etat&&this._majEtat(Rt(this._etat,e))}_surMoi(e){this._etat&&this._majEtat(zt(this._etat,e))}_majEtat(e){let t=this._etat;this._etat=e,t&&(t.moi.profil!==e.moi.profil||t.moi.membre_id!==e.moi.membre_id)&&(this._bandeau=Kt(e.moi,e).bandeau),e.moi.profil===`ecran`?this._ecran.verifier(e):this._enfant&&this._ecran.oublier();let n=this._glisse;if(n&&t){let r=t.tickets.get(n.ticketId),i=e.tickets.get(n.ticketId);(!i||r&&i.version!==r.version)&&(this._glisser.annuler(),this._glisse=null,this.notifier({titre:P.erreurs.conflitVersion,texte:P.erreurs.glissementAnnule}))}this._apercu&&!e.tickets.has(this._apercu)&&(this._apercu=null,this.notifier({titre:P.erreurs.introuvable,texte:P.apercu.disparu})),this._attente&&!e.tickets.has(this._attente.ticket.id)&&(this._attente=null),this._confirmation&&!e.tickets.has(this._confirmation.id)&&(this._confirmation=null)}notifier(e){let t=++this._numeroNotification;this._notifications=[...this._notifications,{id:t,...e}],this._minuteriesNotifications.set(t,this.horloge.setTimeout(()=>this._fermerNotification(t),Ze))}_fermerNotification(e){let t=this._minuteriesNotifications.get(e);t!==void 0&&this.horloge.clearTimeout(t),this._minuteriesNotifications.delete(e),this._notifications=this._notifications.filter(t=>t.id!==e)}_fermerNotifications(){for(let e of this._minuteriesNotifications.values())this.horloge.clearTimeout(e);this._minuteriesNotifications.clear(),this._notifications.length&&(this._notifications=[])}_choisirEnfant(e){this._ecran.choisir(e),this._enfant=e,this._client&&(this._client.auNomDe=e);let t=this._etat;this._vue=Ut(t?Gt(t)?.id??null:null),this._courante=null}_retourSelecteur(){this._enfant=null,this._client&&(this._client.auNomDe=null),this._glisser.annuler(),this._glisse=null,this._apercu=null,this._attente=null,this._confirmation=null,this._menuVues=!1,this._fermerNotifications()}_etroit(){return this.narrow||this._largeurEtroite}_acteur(e){return et(e.moi,this._enfant)}_actif(e,t){return this._etatClient===`abonne`&&e.protocole===1&&!tt(t)}_contexte(e){let t=this._acteur(e);return{etat:{...e,tickets:zn(e.tickets,this._deplacements.surcouches)},acteur:t,actif:this._actif(e,t),maintenant:this._maintenant,enEnvoi:this._deplacements.enEnvoi,glisse:this._glisse,etroit:this._etroit(),action:e=>this._agir(e)}}_ticketServeur(e){return this._etat?.tickets.get(e)}_agir(e){switch(e.type){case`apercu`:this._apercu=e.ticketId;return;case`vue`:this._vue=e.vue,this._courante=null;return;case`onglet-mobile`:this._onglet=e.statut;return}let t=this._ticketServeur(e.ticketId);if(!t||!this._client)return;let n=this._client;switch(e.type){case`prendre`:this._deplacements.action(t.id,()=>n.prendre(t));return;case`rendre`:this._deplacements.action(t.id,()=>n.rendre(t));return;case`valider`:this._deplacements.action(t.id,()=>n.valider(t));return;case`ecarter`:this._confirmation=t;return;case`deplacer`:this._demanderDeplacement(t,e.statut,void 0);return}}_demanderDeplacement(e,t,n){t===`en_attente`&&e.statut!==`en_attente`?this._attente={ticket:e,statut:t,ordre:n}:this._deplacements.deplacer({ticket:e,statut:t,ordre:n})}_validerAttente(e){let t=this._attente;this._attente=null,t&&this._deplacements.deplacer({...t,attente:e})}_confirmerEcart(){let e=this._confirmation;this._confirmation=null;let t=this._client;e&&t&&this._deplacements.action(e.id,()=>t.ecarter(e))}_zoneAutorisee(e,t){let n=this._etat,r=this._ticketServeur(e);if(!n||!r)return!1;let i=this._acteur(n);return this._actif(n,i)?t.statut===r.statut?U(i,r,r.statut):U(i,r,t.statut)&&!at(i,r,t.statut,n):!1}_deposer(e,t){let n=this._etat,r=this._ticketServeur(e);if(!t||!n||!r)return;let i=zn(n.tickets,this._deplacements.surcouches),a=t.zone.statut,o,s=t.index;if(t.zone.onglet){if(a!==r.statut){this._demanderDeplacement(r,a,void 0);return}o=this._ticketsColonneAffichee(a).filter(e=>e.id!==r.id),s=o.length}else o=t.zone.cartes.map(e=>i.get(e.id)).filter(e=>e!==void 0&&e.id!==r.id);if(a===r.statut&&o.filter(e=>Bt(e,r)<0).length===s)return;let c=Hn(o.map(e=>e.ordre),s);this._demanderDeplacement(r,a,c)}_ticketsColonneAffichee(e){let t=this._etat,n=this._vue;return!t||!n?[]:Xt({...t,tickets:zn(t.tickets,this._deplacements.surcouches)},n,this._maintenant).filter(t=>t.statut===e).sort(Bt)}_choisirOnglet(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(e.startsWith(`enr:`)){this._ouvrirVueEnregistree(e.slice(4));return}let r;r=e===`globale`?X():e===`projet`?Vt(Q(t)[0]?.id??null):e===`mes-taches`&&n.membreId||n.membreId&&!n.ecranPartage?Ht(n.membreId):Ut(Gt(t)?.id??un(t)[0]?.id??null),this._vue=r,this._courante=null}_ouvrirVueEnregistree(e){let t=this._etat,n=this._vuesEnregistrees.find(t=>t.id===e);t&&n&&(this._vue=On(n,t),this._vue.type===`projet`&&!this._vue.projets&&(this._vue={...this._vue,projets:Q(t)[0]?[Q(t)[0].id]:null}),this._courante=e,this._menuVues=!1)}async _sauverVues(e){let t=this._stockage,n=!1;if(await this._vuesPretes()&&t&&this._stockage===t){let r=this._vuesEnregistrees,i=e(r);this._vuesEnregistrees=i,n=await t.enregistrer(i),!n&&this._vuesEnregistrees===i&&(this._vuesEnregistrees=r)}return n?null:(this._menuVues||this.notifier({titre:P.erreurs.erreur,texte:P.vues.nonEnregistree}),P.vues.nonEnregistree)}async _enregistrerVue(e){let t=this._vue;if(!t)return null;if(!await this._vuesPretes())return P.vues.nonEnregistree;let n=Tn(e,this._vuesEnregistrees);if(n)return n;let r=Dn(e,t),i=await this._sauverVues(e=>[...e,r]);return i||(this._courante=r.id),i}_epinglerVue(e){return this._sauverVues(t=>t.map(t=>t.id===e?{...t,epinglee:!t.epinglee}:t))}async _supprimerVue(e){let t=await this._sauverVues(t=>t.filter(t=>t.id!==e));return!t&&this._courante===e&&(this._courante=null),t}_bandeaux(e,t){let n=this.panel?.config?.version;return T`${n&&this.versionModule&&n!==this.versionModule?T`<div class="bandeau alerte" role="status">
          ${P.bandeaux.nouvelleVersion}
          <button type="button" class="bouton primaire" @click=${()=>location.reload()}>
            ${P.bandeaux.recharger}
          </button>
        </div>`:D}
    ${e.protocole===1?D:T`<div class="bandeau erreur" role="status">${P.bandeaux.protocole}</div>`}
    ${t.profil===`lecteur`?T`<div class="bandeau" role="status">${P.bandeaux.lectureSeule}</div>`:D}
    ${this._bandeau===`sans_membre`&&t.profil===`parent`&&!t.membreId?T`<div class="bandeau" role="status">${P.bandeaux.sansMembre}</div>`:D}`}_vueGlobale(e,t,n){let{etat:r}=e,i=t.regroupement===`projet`?Qt(n,r):t.regroupement===`personne`?en(n,r,{membres:Z(t,r),garderVides:!1,complets:!0}):null;return T`<kf-barre-filtres
        .ctx=${e}
        .vue=${t}
        .compteur=${ln(n.length,r.reglages)}
      ></kf-barre-filtres>
      <kf-tableau .ctx=${e} .tickets=${n} .couloirs=${i}></kf-tableau>`}_contenu(e,t){let n=qt(e.etat,e.maintenant),r=Xt(e.etat,t,e.maintenant);return e.etroit?T`<kf-mobile
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
        .onglet=${this._onglet}
      ></kf-mobile>`:t.type===`projet`?T`<kf-vue-projet .ctx=${e} .vue=${t} .visibles=${n} .tickets=${r}></kf-vue-projet>`:t.type===`personne`?T`<kf-vue-personne
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
      ></kf-vue-personne>`:this._vueGlobale(e,t,r)}_dialogues(e){let t=this._apercu?e.etat.tickets.get(this._apercu):void 0;return T`${t?T`<kf-apercu .ctx=${e} .ticket=${t} .surFermer=${()=>this._apercu=null}></kf-apercu>`:D}
    ${this._attente?T`<kf-dialogue-attente
          .ticket=${this._attente.ticket}
          .aujourdhui=${pt(this._maintenant)}
          .surValider=${e=>this._validerAttente(e)}
          .surAnnuler=${()=>this._attente=null}
        ></kf-dialogue-attente>`:D}
    ${this._confirmation?T`<kf-confirmation
          .titreTicket=${this._confirmation.titre}
          .surConfirmer=${()=>this._confirmerEcart()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation>`:D}
    ${this._menuVues?T`<kf-menu-vues
          .vues=${this._vuesEnregistrees}
          .surEnregistrer=${e=>this._enregistrerVue(e)}
          .surOuvrir=${e=>this._ouvrirVueEnregistree(e)}
          .surEpingler=${e=>this._epinglerVue(e)}
          .surSupprimer=${e=>this._supprimerVue(e)}
          .surFermer=${()=>this._menuVues=!1}
        ></kf-menu-vues>`:D}`}_notificationsHtml(){return T`<kf-notifications
      .notifications=${this._notifications}
      .surFermer=${e=>this._fermerNotification(e)}
    ></kf-notifications>`}render(){let e=this._etroit(),t=this._etat,n=`panneau ${e?`etroit`:``} ${this._etatClient===`abonne`?``:`hors-ligne`}`;if(!t){let t=this._etatClient===`indisponible`?P.etat.nonCharge:this._etatClient===`session_expiree`?P.etat.sessionExpiree:P.etat.chargement;return T`<div class=${n}>
        <kf-entete .etroit=${e} .etatClient=${this._etatClient}></kf-entete>
        <p class="message-central" role="status">${t}</p>
        ${this._notificationsHtml()}
      </div>`}let r=this._contexte(t),i=r.acteur,a=t.moi.profil===`ecran`,o=this._enfant?t.membres.get(this._enfant)??null:null,s=a&&![...t.membres.values()].some(e=>e.role===`enfant`),c=a&&!this._enfant&&!s,l=s&&!this._enfant?X():this._vue??X();return T`<div class=${n}>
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
        ${c?T`<kf-qui-es-tu .etat=${t} .surChoisir=${e=>this._choisirEnfant(e)}></kf-qui-es-tu>`:T`${s?T`<div class="bandeau alerte" role="status">${P.ecran.aucunEnfant}</div>`:D}
            ${this._contenu(r,l)}`}
      </div>
      ${c?D:this._dialogues(r)}
      ${this._notificationsHtml()}
      <div data-fantome></div>
    </div>`}};z(`kanban-familial-panel`,nr);export{nr as KanbanFamilialPanel,Qn as LARGEUR_ETROITE_PX,Zn as PROTOCOLE,$n as lireVersionModule};