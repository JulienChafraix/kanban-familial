var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=/* @__PURE__ */ new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,ee=globalThis,te=ee.trustedTypes,ne=te?te.emptyScript:``,re=ee.reactiveElementPolyfillSupport,ie=(e,t)=>e,ae={toAttribute(e,t){switch(t){case Boolean:e=e?ne:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},oe=(e,t)=>!l(e,t),se={attribute:!0,type:String,converter:ae,reflect:!1,useDefault:!1,hasChanged:oe};Symbol.metadata??=Symbol(`metadata`),ee.litPropertyMetadata??=/* @__PURE__ */ new WeakMap;var ce=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=se){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??se}static _$Ei(){if(this.hasOwnProperty(ie(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(ie(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(ie(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=/* @__PURE__ */ new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=/* @__PURE__ */ new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=/* @__PURE__ */ new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=/* @__PURE__ */ new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?ae:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?ae:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??oe)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=/* @__PURE__ */ new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=/* @__PURE__ */ new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=/* @__PURE__ */ new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};ce.elementStyles=[],ce.shadowRootOptions={mode:`open`},ce[ie(`elementProperties`)]=/* @__PURE__ */ new Map,ce[ie(`finalized`)]=/* @__PURE__ */ new Map,re?.({ReactiveElement:ce}),(ee.reactiveElementVersions??=[]).push(`2.1.2`);var le=globalThis,ue=e=>e,de=le.trustedTypes,fe=de?de.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,pe=`$lit$`,h=`lit$${Math.random().toFixed(9).slice(2)}$`,me=`?`+h,he=`<${me}>`,ge=document,_e=()=>ge.createComment(``),ve=e=>e===null||typeof e!=`object`&&typeof e!=`function`,ye=Array.isArray,be=e=>ye(e)||typeof e?.[Symbol.iterator]==`function`,xe=`[ 	
\f\r]`,Se=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Ce=/-->/g,we=/>/g,Te=RegExp(`>|${xe}(?:([^\\s"'>=/]+)(${xe}*=${xe}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),Ee=/'/g,De=/"/g,Oe=/^(?:script|style|textarea|title)$/i,ke=e=>(t,...n)=>({_$litType$:e,strings:t,values:n}),g=ke(1),_=ke(2),v=Symbol.for(`lit-noChange`),y=Symbol.for(`lit-nothing`),Ae=/* @__PURE__ */ new WeakMap,je=ge.createTreeWalker(ge,129);function Me(e,t){if(!ye(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return fe===void 0?t:fe.createHTML(t)}var Ne=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=Se;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===Se?c[1]===`!--`?o=Ce:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=Te):(Oe.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=Te):o=we:o===Te?c[0]===`>`?(o=i??Se,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?Te:c[3]===`"`?De:Ee):o===De||o===Ee?o=Te:o===Ce||o===we?o=Se:(o=Te,i=void 0);let d=o===Te&&e[t+1].startsWith(`/>`)?` `:``;a+=o===Se?n+he:l>=0?(r.push(s),n.slice(0,l)+pe+n.slice(l)+h+d):n+h+(l===-2?t:d)}return[Me(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},Pe=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=Ne(t,n);if(this.el=e.createElement(l,r),je.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=je.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(pe)){let t=u[o++],n=i.getAttribute(e).split(h),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?ze:r[1]===`?`?Be:r[1]===`@`?Ve:Re}),i.removeAttribute(e)}else e.startsWith(h)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(Oe.test(i.tagName)){let e=i.textContent.split(h),t=e.length-1;if(t>0){i.textContent=de?de.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],_e()),je.nextNode(),c.push({type:2,index:++a});i.append(e[t],_e())}}}else if(i.nodeType===8){if(i.data===me)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(h,e+1))!==-1;)c.push({type:7,index:a}),e+=h.length-1}}a++}}static createElement(e,t){let n=ge.createElement(`template`);return n.innerHTML=e,n}};function Fe(e,t,n=e,r){if(t===v)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=ve(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=Fe(e,i._$AS(e,t.values),i,r)),t}var Ie=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??ge).importNode(t,!0);je.currentNode=r;let i=je.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new Le(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new He(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=je.nextNode(),a++)}return je.currentNode=ge,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},Le=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=y,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=Fe(this,e,t),ve(e)?e===y||e==null||e===``?(this._$AH!==y&&this._$AR(),this._$AH=y):e!==this._$AH&&e!==v&&this._(e):e._$litType$===void 0?e.nodeType===void 0?be(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==y&&ve(this._$AH)?this._$AA.nextSibling.data=e:this.T(ge.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=Pe.createElement(Me(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new Ie(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=Ae.get(e.strings);return t===void 0&&Ae.set(e.strings,t=new Pe(e)),t}k(t){ye(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(_e()),this.O(_e()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=ue(e).nextSibling;ue(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},Re=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=y,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(/* @__PURE__ */ new String),this.strings=n):this._$AH=y}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=Fe(this,e,t,0),a=!ve(e)||e!==this._$AH&&e!==v,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=Fe(this,r[n+o],t,o),s===v&&(s=this._$AH[o]),a||=!ve(s)||s!==this._$AH[o],s===y?e=y:e!==y&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===y?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},ze=class extends Re{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===y?void 0:e}},Be=class extends Re{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==y)}},Ve=class extends Re{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=Fe(this,e,t,0)??y)===v)return;let n=this._$AH,r=e===y&&n!==y||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==y&&(n===y||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},He=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){Fe(this,e)}},Ue={M:pe,P:h,A:me,C:1,L:Ne,R:Ie,D:be,V:Fe,I:Le,H:Re,N:Be,U:Ve,B:ze,F:He};(0,le.litHtmlPolyfillSupport)?.(Pe,Le),(le.litHtmlVersions??=[]).push(`3.3.3`);var We=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new Le(t.insertBefore(_e(),e),e,void 0,n??{})}return i._$AI(e),i},Ge=globalThis,Ke=class extends ce{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=We(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return v}};Ke._$litElement$=!0,Ke.finalized=!0,Ge.litElementHydrateSupport?.({LitElement:Ke}),(0,Ge.litElementPolyfillSupport)?.({LitElement:Ke}),(Ge.litElementVersions??=[]).push(`4.2.2`);var b=e=>e===1?``:`s`,x=e=>`${e}'s`;function S(e){return e.length<=1?e.join(``):`${e.slice(0,-1).join(`, `)} and ${e[e.length-1]}`}var qe=new Intl.PluralRules(`en-GB`,{type:`ordinal`}),Je={one:`st`,two:`nd`,few:`rd`,other:`th`},Ye=e=>`${e}${Je[qe.select(e)]??`th`}`;function Xe(e){if(e.pour===`groupe`)return e.groupeCree?`“${e.nom}” added for the ${e.groupe} group.`:`Nothing created: the ${e.groupe} group already has one.`;let t=e.sautes.length===1,n=e.pour===`ensemble`?t?`already has it`:`already have it`:t?`already has one`:`already have one`,r=e.sautes.length?`${S(e.sautes)} ${n}.`:``;if(!e.crees.length)return`Nothing created: ${r}`;let i=e.pour===`ensemble`&&e.crees.length>1?`, together`:``,a=`“${e.nom}” added for ${S(e.crees)}${i}.`;return r?`${a} ${r}`:a}var Ze=e=>`${e} day${b(e)}`,Qe=e=>e>1?`Every ${e} weeks`:`Every week`,$e=e=>e>1?`Every ${e} months`:`Every month`,et=e=>e===-1?`the last day`:`the ${Ye(e)}`,tt=(e,t)=>`${e===`jour`?`day`:e===`semaine`?`week`:`month`}${b(t)}`,nt=e=>String(e).padStart(2,`0`),rt={titre:`Family Kanban`,colonnes:{idee:`Ideas`,a_faire:`To do`,en_cours:`In progress`,en_attente:`Waiting`,fait:`Done`},colonnesCourtes:{idee:`Ideas`,a_faire:`To do`,en_cours:`Doing`,en_attente:`Waiting`,fait:`Done`},indications:{idee:`to approve`},vues:{globale:`All`,projet:`By project`,personne:`By person`,mesTaches:`My tasks`,menu:`Views`,choisir:`Current view`,enregistrer:`Save the current view…`,nom:`View name`,valider:`Save`,ouvrir:`Open`,epingler:`Pin`,desepingler:`Unpin`,supprimer:`Delete`,aucune:`No saved views.`,nomVide:`Give the view a name.`,nomLong:`40 characters at most.`,tropDeVues:`20 views at most: delete one first.`,nonEnregistree:`View not saved.`,fermer:`Close`},filtres:{groupe:`Filters`,projets:`Projects`,personnes:`People`,toutLeMonde:`Everyone`,regrouper:`Group by`,aucun:`None`,projet:`Project`,personne:`Person`,rechercher:`Search tasks`,afficher:`Show`,tousLesProjets:`All projects`,projetsDeLaCarte:e=>`Project${e.length>1?`s`:``}: ${e.join(`, `)}`,couloirs:`Lanes`,parPersonne:`By person`},filtrer:{bouton:e=>e?`Filter · ${e}`:`Filter`,boutonLu:e=>e?`Filter, ${e} active filter${e===1?``:`s`}`:`Filter`,titre:e=>`Filter “${e}”`,compteur:(e,t)=>`${e} of ${t} task${t===1?``:`s`}`,toutEffacer:`Clear all`,voir:e=>e?`Show ${e} task${e===1?``:`s`}`:`No tasks`,fermer:`Close filters`,retirer:e=>`Remove the filter ${e}`,actifs:`Active filters`,mot:`A word from the title or a label`,motPuce:e=>`“${e}”`,projet:`Project`,personne:`Person`,priorite:`Priority`,echeance:`Due`,nature:`Type`,etiquettes:`Labels`,echeances:{en_retard:`Late`,aujourdhui:`Today`,sept_jours:`Next 7 days`,sans_date:`No date`},vide:`No tasks match the filters.`,videColonne:`No tasks here with these filters.`,masque:{cree:`Created, but hidden by the filters`,enregistre:`Saved, but hidden by the filters`,deplace:`Moved, but hidden by the filters`,fait:`Done, but the task is hidden by the filters`,modele:e=>e>1?`${e} are hidden by the filters.`:`Hidden by the filters.`}},carte:{prioritaire:`High priority`,enRetard:`Late`,aPrendre:`up for grabs`,proposeePar:e=>`Suggested by ${e}`,ideeProposee:`Suggested idea`,relance:e=>`follow up on ${e}`,aRelancer:e=>`to follow up since ${e}`,faitLe:e=>`done on ${e}`,avec:e=>`with ${e}`,plus:e=>`+${e}`,projetInconnu:`Unknown project`,archive:`archived`,envoi:`Sending…`,ouvrir:e=>`${e}: open the preview`},actions:{prendre:`I'll do it`,prendreEcran:`It's me!`,rendre:`Give it back`,rendreEcran:`Not me`,valider:`Approve`,ecarter:`Dismiss`,go:`Start`,goLong:`Start`,fini:`Done`,finiLong:`Mark as done`,deplacerVers:`Move to…`,fermer:`Close`,annuler:`Cancel`},confirmation:{titre:`Dismiss this idea?`,texte:`It will be archived.`},attente:{titre:e=>`Put on hold: ${e}`,motif:`Reason`,exemple:`Plumber on 4 Dec`,relance:`Follow up on`,valider:`Put on hold`,motifObligatoire:`A reason is required.`},apercu:{titre:`Task preview`,projet:`Project`,statut:`Status`,assignes:`Assigned to`,groupe:`Group`,priorite:`Priority`,echeance:`Due`,attente:`Waiting`,relance:`Follow-up`,etiquettes:`Labels`,description:`Description`,creePar:e=>`Created by ${e}`,creeParAutomatisation:`Created by an automation`,aRelancer:`to follow up`,creeLe:e=>`Created on ${e}`,majLe:e=>`Updated on ${e}`,faitLe:e=>`Done on ${e}`,priorites:{basse:`Low`,normale:`Normal`,haute:`High`},groupeAPrendre:e=>`${e} · up for grabs`,personne:`Nobody`,disparu:`This task is no longer on the board.`},personne:{aPrendre:e=>`Up for grabs for the ${e} group`,aPrendreAide:`The first one to click becomes responsible for it.`,aValider:`To approve`,rienAValider:`Nothing to approve.`,ideeDe:e=>`${x(e)} idea`,enCours:(e,t)=>`${e} in progress out of ${t}`,resumePartie:{en_cours:e=>`${e} in progress`,a_faire:e=>`${e} to do`,en_attente:e=>`${e} waiting`},aPrendreCouloir:e=>`${e} · up for grabs`,sansResponsable:`Unassigned`},projet:{onglets:`Current project`,resume:(e,t)=>`${e} task${b(e)} · ${t} idea${b(t)} to approve`,avancement:`Progress`,faits:(e,t)=>`${e} / ${t} done`,aucun:`No projects.`},mobile:{menu:`Home Assistant menu`,colonnes:`Columns`,vide:`Nothing here yet.`},compteur:(e,t)=>`${e} task${b(e)} · Done: ${t}`,faitsRecents:e=>`last ${Ze(e)}`,faitsTous:`all`,indicationFait:e=>Ze(e),etat:{chargement:`Loading the board…`,deconnecte:`Connection lost · reconnecting…`,indisponible:`Kanban unavailable`,nonCharge:`Family Kanban is not loaded in Home Assistant.`,sessionExpiree:`Session expired: reload the page.`},bandeaux:{lectureSeule:`Read only: your account is not linked to any member.`,lectureSeuleArchive:`Read only: your member is archived; a parent can reactivate it.`,sansMembre:`You are not linked to any member: “My tasks” is not available.`,nouvelleVersion:`A new version of the Kanban is available.`,recharger:`Reload`,protocole:`Incompatible server version: reload the page.`},ecran:{quiEsTu:`Who are you?`,note:`Shared screen: what you do next is recorded under your name.`,taches:e=>`${e} task${b(e)}`,aucunEnfant:`No child has been added yet. A parent can add some in Settings.`,tuEs:e=>`You are ${e}`,pasMoi:`That's not me`},erreurs:{refusee:`Action refused`,limite:`Limit reached`,conflitVersion:`Task changed elsewhere`,conflitVersionTexte:`This task has just been changed on another screen. It has been updated: try again if needed.`,impossible:`Action not possible`,introuvable:`Not found`,indisponible:`Kanban unavailable`,connexionPerdue:`Connection lost`,deplacementPerdu:`The move was not saved.`,actionPerdue:`The action was not saved.`,erreur:`Error`,inattendue:`Unexpected error.`,glissementAnnule:`This task has just been changed on another screen.`,limiteMessage:e=>`Limit reached: ${e} task${b(e)} in progress at most.`,serveur:{unauthorized:`You're not allowed to do this.`,invalid_format:`Some fields aren't valid.`,conflict:`This can't be done right now.`,not_found:`Not found: it may have been deleted.`,limite_en_cours:`Finish a task first: the work-in-progress limit is reached.`,etoiles_insuffisantes:e=>`${e} more star${b(e)} needed.`,limite_envies:`That's all for today, come back tomorrow!`,autre:`This can't be done right now.`}},notifications:{fermer:`Close the message`,region:`Messages`,regionInfo:`Information`},archives:{mot:`archived`,mention:e=>`${e} (archived)`},panneaux:{toutReduire:`Collapse all`,toutOuvrir:`Expand all`,reduireColonne:e=>`Collapse the ${e} column`,ouvrirColonne:(e,t)=>`Expand the ${e} column, ${t}`,reduireCouloir:e=>`Collapse the ${e} lane`,ouvrirCouloir:e=>`Expand the ${e} lane`,tickets:e=>e===0?`no tasks`:`${e} task${b(e)}`,ecrans:e=>e===0?`no screens`:`${e} screen${b(e)}`,parents:e=>e===0?`no parents`:`${e} parent${b(e)}`,regles:e=>e===0?`no rules`:`${e} rule${b(e)}`,options:`Language, limits, stars and wishes`,erreur:`Error to review`},natures:{obligatoire:`Mandatory`,coup_de_main:`Helping hand`,coupDeMainEtoile:`Helping hand ★`,choisiParUnParent:`chosen by a parent`,etoile:`Helping hand`,etoileTitre:`Helping hand: earns a star for the child who finishes it`},creation:{nouveauTicket:`New task`,jaiUneIdee:`I have an idea`,plusColonne:e=>`New task in ${e}`,ideeColonne:`Suggest an idea`,flottant:`New task`},fiche:{enregistrerCommeModele:`Save as template`,titreFiche:`Task`,fermer:`Close task`,titre:`Title`,titreExemple:`Fix the leaking sink`,colonne:`Column`,motif:`Waiting for what? (required)`,motifExemple:`Plumber on 4 December`,relance:`Follow up on`,assignes:`Assigned to`,ouGroupe:`or a group`,projet:`Project`,archive:`archived`,echeance:`Due`,heure:`Time`,priorite:`Priority`,nature:`Type`,natureAide:`only a helping hand earns a star for the child who finishes it`,natureProjet:(e,t)=>`Prefilled from the project (${e}: ${t.toLowerCase()}). Parents only.`,natureIdee:`The project's value, applied on approval. Parents only.`,natureTicket:`Parents only.`,picto:`Icon`,pictoAide:`optional: next to the title on cards, large in kids mode`,chercherIcone:`Search icons`,aucun:`None`,pictoChoisi:`Task icon`,pictoActuel:e=>`Current icon: ${e}`,repeter:`Repeat`,bientot:`coming soon`,description:`Description`,ecrire:`Write`,apercu:`Preview`,apercuVide:`Nothing to show.`,etiquettes:`Labels`,ajouterEtiquette:`+ Add`,nouvelleEtiquette:`New label`,retirerEtiquette:e=>`Remove the label ${e}`,historique:(e,t,n,r=!1)=>`${e?`Created by ${e} on ${t}`:r?`Created by an automation on ${t}`:`Created on ${t}`} · Updated on ${n}`,enregistrer:`Save`,annuler:`Cancel`,supprimer:`Delete`,archiver:`Archive`,valider:`Approve`,ecarter:`Dismiss`,envoi:`Sending…`,modifieAilleurs:`This task has just been changed on another screen.`,nonEnregistre:`Your changes were not saved.`,recharger:`Reload`,votreTexte:`Your text (copy it if needed)`,disparu:`This task is no longer on the board.`,connexionPerdue:`Connection lost: the task was not saved.`,droitsChanges:`Your rights have changed: the form closed without saving anything.`,choixIdee:`What you suggest`,cestUneIdee:`It's an idea`,jeMenOccupe:`I'll do it`,ideePartie:`Your idea is on its way! A parent will look at it.`,ticketCree:`Got it!`,confirmer:{ecarter:`Dismiss this idea? It will be archived.`,archiver:`Archive this task? It leaves the board and stays in the history.`,supprimer:`Delete this task for good? Archive it instead to keep the history.`,boutonEcarter:`Dismiss`,boutonArchiver:`Archive`,boutonSupprimer:`Delete for good`,abandonner:`Discard the changes?`,boutonAbandonner:`Discard`},erreurs:{titreVide:`A title is required.`,motifVide:`A reason is required when waiting.`,heureSansDate:`A time needs a date.`,picto:`A single emoji, or an mdi:name icon.`,projetVide:`Choose a project.`,tropLong:e=>`${e} characters at most.`,tropEtiquettes:e=>`${e} labels at most.`,etiquetteLongue:e=>`${e} characters at most per label.`}},icones:{titre:`Search icons`,recherche:`Search (broom, teeth, dog…)`,aucune:`No icons found.`,utiliser:e=>`Use ${e}`,picker:`All Home Assistant icons`},parametres:{entree:`Settings`,titre:`Kanban settings`,reserve:`Parents only`,retour:`← Board`,archiver:`Archive`,reactiver:`Reactivate`,ouvertsAReassigner:`Open tasks to reassign or finish:`,etAutres:e=>`… and ${e} other${b(e)}`,archives:{titre:`Archived`,membres:`Members`,groupes:`Groups`,aide:`An archived member or group no longer appears in the choices. Its history stays.`,reactiverNom:e=>`Reactivate ${e}`},refuses:`Settings are for parents only.`,chargement:`Loading accounts…`,erreurComptes:`Could not read the Home Assistant accounts.`,enregistrer:`Save`,annuler:`Cancel`,supprimer:`Delete`,modifier:`Edit`,nomVide:`A name is required.`,membres:{titre:`Members`,ajouter:`+ Add a member`,nouveau:`New member`,prenom:`First name`,prenomVide:`A first name is required.`,role:`Role`,parent:`Parent`,enfant:`Child`,couleur:`Colour`,couleurLibre:`Other colour`,avatar:`Avatar`,initiales:`Initials`,avatarActuel:`Current avatar`,kawaii:`Kawaii avatars`,kawaiiAide:`The circle takes the member's colour.`,personne:`Home Assistant person`,aucune:`None`,personneTexte:`person.name (optional)`,compte:`Home Assistant account`,aucunCompte:`None`,sansCompte:`No account, uses the tablet`,enfantSansCompte:`Kids have no account: they use the shared screen.`,delier:`Unlink`,lieA:e=>`Linked to the account ${e}`,soiMeme:`This is your member: role, account and deletion are locked.`,historique:`Has a history: archive it instead.`,historiqueAide:`Archive it instead: it disappears from the choices, its history stays and you can reactivate it.`,confirmerArchivage:e=>`Archive ${e}? This member disappears from the choices and their sensors are removed. Their history stays; you can reactivate them.`,soiArchiver:`This is your member: you can't archive it.`,confirmerSuppression:e=>`Delete ${e}?`,modifierNom:e=>`Edit ${e}`,telephones:e=>`Notifications: ${e} phone${b(e)}`,aucunTelephone:`Notifications: no phone`,raisons:{ecran:`shared screen`,desactive:`disabled`,lie:`already linked to a member`,inexistant:`does not exist`}},groupes:{titre:`Groups`,creer:`+ Create a group`,nom:`Name`,membres:`Members`,regles:{parent:`automatic: Parent role`,enfant:`automatic: Child role`,tous:`automatic`,libre:`hand-picked`},parDefaut:`Default group: only its name can be changed.`,confirmerSuppression:e=>`Delete the ${e} group?`,refusAide:`Reassign its tasks, or archive the group.`,confirmerArchivage:e=>`Archive the ${e} group? It disappears from the choices; its members don't change. You can reactivate it.`,modifierNom:e=>`Edit the ${e} group`},projets:{titre:`Projects`,nouveau:`+ New project`,nom:`Name`,icone:`Icon`,couleur:`Colour`,ouverts:e=>`${e} open`,archive:`archived`,natureParDefaut:`Default task type`,natureLibelle:e=>`Default task type for the ${e} project`,note:`The default type prefills every new task in the project; a parent can change it task by task. Only helping hands earn stars for the kids.`,archiver:`Archive`,desarchiver:`Unarchive`,archiverPlutot:`Archive this project`,entite:e=>`Home Assistant list: ${e}`,confirmerSuppression:e=>`Delete the ${e} project?`,modifierNom:e=>`Edit the ${e} project`},options:{titre:`Options`,ecrans:`Shared screens`,comptesDeclares:`Declared accounts`,aucunCompte:`No account available.`,compteEcran:`shared screen · child rights`,compteLecteur:`not an administrator · read only`,nonConforme:e=>`not valid: ${e}`,raisons:{inexistant:`does not exist`,desactive:`disabled`,systeme:`system account`,admin:`administrator`,lie:`linked to a member`},confirmerAjout:e=>`Declare ${e} a shared screen? It will have a child's rights and act on behalf of the chosen child.`,confirmerRetrait:e=>`Remove ${e} from the shared screens? It will only be able to read the board.`,confirmerRetraitAdmin:e=>`Remove ${e} from the shared screens? It will get a parent's rights back (Home Assistant administrator).`,confirmerRetraitLie:(e,t)=>`Remove ${e} from the shared screens? It will get ${x(t)} rights back.`,confirmer:`Confirm`,droits:`Rights`,droitsTexte:`Those of a child: suggest an idea, take and move their own tasks.`,quiAgit:`Who acts`,quiAgitTexte:`The child who taps their avatar (“It's me”). Their name is what stays in the history.`,rappel:`Only parents have a Home Assistant account. Any parent manages members, groups, projects and settings, even if they are not a Home Assistant administrator. An administrator not linked to a member is treated as a parent; any other unlinked account can only read.`,enfantsCreent:`Kids create tasks directly`,enfantsCreentAide:`Off by default: what they add goes to Ideas.`,faitsVisibles:`Done tasks visible for`,faitsVisiblesAide:`Then they move to the history.`,faitsTousVisibles:`Done tasks stay visible.`,jours:e=>`day${b(e)}`,limite:`Kids' work-in-progress limit`,limiteAide:`For kids only. A parent can go over it.`,parEnfant:`per child`,borne:(e,t)=>`Between ${e} and ${t}.`,boite:`Idea box`,boiteAide:`Everyone suggests, a parent approves or dismisses.`,etoiles:`Stars in kids mode`,etoilesAide:`A finished helping hand earns a star. Each child only sees their own.`,prixEnvie:`Price of a wish written by a child`,prixEnvieAide:`When a child writes their own wish ("I have another wish"). This was "Price of a wish".`,prixEtoiles:e=>`${e} star${b(e)}`,moinsCher:`Cheaper`,plusCher:`More expensive`,langue:`Language`,langueAuto:`Same as Home Assistant`,langueAideAuto:e=>`Panel, wall card and notifications. Each account follows the language of its Home Assistant profile (here: ${e}).`,langueAideNotifications:e=>`Notifications follow the Home Assistant system language (here: ${e}).`,langueAideForcee:e=>`Panel, wall card and notifications, in ${e} for the whole family, whatever the profile.`},tirelires:{titre:`Piggy banks`,aide:`Stars are earned on their own. A parent corrects a balance, with a reason: the correction stays in the history.`,disponible:e=>`${e} ★`,disponibleLong:e=>`${e} star${b(e)} to spend`,reserve:e=>`${e} set aside`,semaine:e=>`${e} this week`,corriger:`Correct`,corrigerNom:e=>`Correct ${x(e)} stars`,historique:`History`,historiqueNom:e=>`${x(e)} star history`,masquer:`Hide`,montant:`Correction`,moins:`Remove a star`,plus:`Add a star`,motif:`Reason (optional)`,motifExemple:`birthday`,apercu:(e,t)=>`${e} → ${t}`,negatif:e=>`At most −${e}: the balance can't go below zero.`,nul:`Choose a number of stars to add or remove.`,enregistrer:`Save`,annuler:`Cancel`,chargement:`Reading the history…`,aucun:`No movements.`,erreurJournal:`Could not read the history.`,archives:e=>`Archived kids (${e})`,par:e=>`by ${e}`,parAutomatisation:`by an automation`,lignes:{gain:e=>`+1 · ${e}`,retrait:(e,t,n)=>`${e===0?`0`:`−${Math.abs(e)}`} · ${t}${n?` · ${n}`:``}`,tirelireVide:` (piggy bank empty)`,reservation:(e,t)=>`−${e} set aside · ${t}`,debit:(e,t)=>`${e} taken · ${t} (wish approved)`,remboursement:(e,t)=>`+${e} given back · ${t}`,correction:(e,t)=>`Correction ${e>0?`+`:`−`}${Math.abs(e)}${t?` · ${t}`:``}`},raisons:{sortie_fait:`moved out of Done`,nature:`no longer a helping hand`,assignes:`reassigned`,autre:`removed`}},notifications:{titre:`Parent notifications`,companion:`on the Companion app`,famille:`For the whole family`,parents:`For each parent`,types:{assignation:{libelle:`A task given to a parent`,aide:`Or a task for their group, if nobody has it yet.`,court:`Given`},fait_enfant:{libelle:`A child finished a task`,aide:`Parents are told, except the one who moved it to Done.`,court:`Finished`},idee:{libelle:`An idea is waiting for approval`,aide:`The link opens the idea: approve or dismiss it.`,court:`Idea`},relance:{libelle:`Follow-up on a waiting task`,aide:`On its follow-up date, at 8 am.`,court:`Follow-up`},verification:{libelle:`A helping hand is waiting for my check`,aide:`Approve or “Not yet” from the notification.`,court:`To check`}},telephones:e=>`${e} phone${b(e)}`,sansLien:`without a link to the task`,aucunTelephone:`No phone found: set their person (person.*) in their member form, or link their account, then install the Companion app.`,chargement:`Looking for phones…`,erreurLecture:`Could not read the parents' phones.`,coupeFamille:`off for the whole family`,choixDe:e=>`${x(e)} notifications`,caseDe:(e,t)=>`${e}: ${t}`,tester:`Send a test`,testerDe:e=>`Send a test to ${e}`,envoi:`Sending…`,testEnvoye:e=>`Test sent to ${e} phone${b(e)}.`,testErreur:e=>`Sending failed: ${e}.`,aucunParent:`No active parent.`},verification:{titre:`Helping hands to check`,nouveau:`new`,aide:`For the ticked children, a parent checks the task before the star arrives. Off by default.`,effetOui:`A parent checks first`,effetNon:`The star arrives straight away`,enAttente:e=>`${e} waiting`,enAttenteLong:e=>`${e} task${b(e)} waiting for a check`,garde:(e,t)=>`${e} has ${t} task${b(t)} waiting: ${t>1?`they stay`:`it stays`} to check. The next ones will give the star straight away.`,regle:`Tasks already waiting stay to check, even if the child is unticked. A parent who moves the task to Done themselves gives the star straight away.`,enClair:`In short`,clairOui:e=>`${S(e)}: the star arrives once a parent has checked the task.`,clairNon:e=>`${S(e)}: the star arrives as soon as the task is finished.`,clairOu:`To check on the phone: the notification (Approve or Not yet) or the “To check” list in the panel. “Not yet” sends the card back to To do, without a star, with an optional note.`,aucunEnfant:`No active child.`},envies:{titre:`Wishes offered by parents`,nombre:e=>`${e} wish${e===1?``:`es`}`,vide:`empty list`,aide:`Children see these first, from cheapest to most expensive, before writing their own. Empty list: they write their wish straight away. After the update, the list holds the four previous wishes, at the same price.`,liste:`List of offered wishes`,glisser:`Drag to reorder`,poignee:e=>`Drag to reorder "${e}"`,position:(e,t,n)=>`"${e}": ${t} of ${n}`,modifier:e=>`Edit "${e}"`,retirer:e=>`Remove "${e}"`,retirerCourt:`Remove`,prix:e=>`Price: ${e} star${b(e)}`,moinsCher:e=>`"${e}" cheaper`,plusCher:e=>`"${e}" dearer`,tous:`All children`,certains:`Some`,seulement:e=>`${S(e)} only`,uneSeuleFois:`Once only`,uneSeuleFoisCourt:`once only`,uneSeuleFoisAide:`It leaves the list once granted. Otherwise, it stays.`,listeVide:e=>`No wishes offered. Children write their own, for ${e} star${b(e)}.`,resume:e=>{let t=e=>`${e} star${b(e)}`,n=e=>e.min===e.max?`(${t(e.min)})`:`(${e.min} to ${t(e.max)})`,r=e.filter(e=>e.nombre>0),i=e.filter(e=>e.nombre===0),a=[];if(r.length){let e=r.map((e,t)=>t===0?`${e.prenom} sees ${e.nombre} wish${e.nombre===1?``:`es`} ${n(e)}`:`${e.prenom} ${e.nombre} ${n(e)}`);a.push(`${e.join(`, `)}.`)}if(i.length){let e=S(i.map(e=>e.prenom));a.push(i.length>1?`${e} see none.`:`${e} sees none.`)}return a.push(`A wish already asked for keeps its title and price, even if you change them later.`),a.join(` `)},retiree:e=>`"${e}" removed from the list.`,annuler:`Undo`,ajouter:`Add a wish`,nouvelle:`New wish`,idees:`One-tap ideas`,ideesPrefixe:`Ideas:`,dejaLa:e=>e>1?`(${e} other ideas are already in the list)`:`(one other idea is already in the list)`,pictoLibelle:`Picture`,picto:e=>`Picture ${e}: tap to change`,champTitre:`Title (what the child sees)`,champTitreCourt:`Wish title`,exemple:`E.g. Homemade pizza on Saturday`,champPrix:`Price (1 to 50)`,champPrixCourt:`Price`,pourQui:`For whom`,boutonAjouter:e=>`Add the wish · ${e} star${b(e)}`,enregistrer:`Save`,fermer:`Cancel`,auMoinsUn:`Choose at least one child`,titreObligatoire:`Give the wish a title.`,envoi:`Sending…`,ajoutee:(e,t)=>`"${e}" added, for ${t} star${b(t)}.`,enregistree:e=>`"${e}" saved. A wish already asked for keeps its old price.`},limiteEnvies:{titre:`Wishes per day and per child`,aide:`Counts every wish made today, picked or written. A wish you turn down no longer counts. Ideas stay free, with no limit.`,aucune:`No limit`,parJour:e=>`${e} per day`,parEnfant:`For each child`,commeFamille:e=>`Same as the family (${e===`aucune`?`no limit`:`${e} per day`})`,pour:e=>`Wishes per day for ${e}`,enClair:`In short`,clair:(e,t)=>`${e}: ${t===`aucune`?`no limit`:`${t} wish${t===1?``:`es`} per day`}`,bloquer:`To stop all wishes, close the idea box or pause the stars.`},assistants:{titre:`AI assistants`,intro:`Ask Claude, Gemini or Assist to list your tasks, move them forward or create new ones. Every action goes through Home Assistant, with the rights of your account.`,autoriser:`Allow assistants`,nouveau:`new`,aideAutoriser:`Off by default. When off, no assistant sees the Kanban: its actions disappear from Home Assistant.`,eteintExplication:`Turn it on to choose what assistants can do, who can use them, and see the address to give them.`,peuvent:`What they can do`,lire:`Read only`,lireTexte:`List, search, summarize: my tasks, a member's or a project's, overdue, today's.`,agir:`Read and act`,agirTexte:`Also: create, move, complete, take, reassign, change the due date, add a note, archive. The assistant asks for your approval before each change.`,jamais:`Never through an assistant: delete, empty the archives, manage members, groups, projects, settings, stars, templates and recurring tasks. These stay in the panel.`,qui:`Who can use them`,quiAide:`Everyone talks to the assistant with their own Home Assistant account, and acts with its rights. An unchecked account gets "Assistants are not allowed for your account".`,effetAgir:`Parent: reads and acts, as in the panel`,effetLire:`Parent: reads only`,effetNon:`No assistant for this account`,nonConcerne:`No Home Assistant account: not concerned`,adminSansMembre:e=>`${e} (administrator, no member)`,aucunCandidat:`No parent is linked to a Home Assistant account.`,recoit:`What the assistant receives`,recoitAide:`The assistant sends what it reads to the AI service you chose (Anthropic, Google…). The Kanban only sends what is needed.`,etoiles:`Children's stars and wishes`,etoilesOui:`On: piggy banks and pending wishes can be read by the assistant.`,etoilesNon:`Off by default: neither piggy banks nor wishes leave the house. Children's other tasks stay readable.`,envoye:`Sent`,envoyeTexte:`The tasks your account sees: title, project, column, assignees' first names, due date, waiting reason. Project and member names.`,jamaisEnvoye:`Never sent`,jamaisEnvoyeTexte:`Avatars, colors, Home Assistant accounts and IDs, phones, settings, star history, tasks archived more than 30 days ago.`,brancher:`Connect an assistant`,brancherAide:`Once for the whole house: add the Home Assistant "Model Context Protocol" integration and select "Kanban familial". Then each parent connects their assistant with this address.`,adresse:`MCP server address`,copier:`Copy`,copiee:`Copied`,adresseLocale:`Local address: it only works at home. For Claude or Gemini, set Home Assistant's external URL (Settings › System › Network).`,sansAdresse:`Home Assistant does not know its address: set it in Settings › System › Network.`,mcpOk:e=>`Home Assistant MCP server found, “Kanban familial” API selected: ${e} action${e===1?``:`s`} offered`,mcpAbsent:`Home Assistant MCP server not found: add it in Settings › System › AI.`,mcpNonServi:`The MCP server does not serve the Kanban: select “Kanban familial” in its options.`,mcpTous:`The MCP server exposes all AI tools ("Expose all AI tools"): it then requires an administrator account. For a parent who is not an administrator, uncheck it and select "Kanban familial".`,mcpLectureSeule:`The MCP server is read-only ("Read-only"): write actions are not offered there.`,mcpPlusieurs:`Several MCP servers are configured: keep only one.`,nonAdmin:e=>`${S(e)} ${e.length>1?`are`:`is`} not an administrator: the MCP server will refuse them while "Require an administrator account" is checked in its options.`,clients:`Step-by-step guide`,claude:`Claude`,claudeTexte:`Computer, web and phone: a custom connector.`,gemini:`Gemini CLI`,geminiTexte:`On a computer, with an access token.`,assist:`Assist`,assistTexte:`By voice or keyboard, in Home Assistant.`,reverifier:`Check again`,guidePage:`assistants-en.md`,guideLien:e=>`Step-by-step guide: ${e}`,journal:`Latest actions through an assistant`,journalMention:`the last 100`,journalVide:`No action yet.`,journalAide:`Refusals are listed too. kanban_familial_ticket_* events carry "via an assistant", for your automations.`,voir100:`Show all 100`,voirMoins:`Show the last 10`,quiInconnu:`No account`,refuse:e=>`refused: ${e}`,gestes:{mes_taches:`asked for their tasks`,taches:`read tasks`,chercher:`searched tasks`,tache:`read a task`,famille:`read the family and projects`,envies:`read the wishes`,creer:`created`,deplacer:`moved`,prendre:`took`,assigner:`assigned`,modifier:`changed`,noter:`added a note to`,archiver:`archived`},cite:e=>`\u201c${e}\u201d`,tachesN:e=>`${e} task${e===1?``:`s`}`,motifs:{assistant_eteint:`assistants turned off`,assistant_compte_refuse:`account not allowed`,assistant_lecture_seule:`read only`,unauthorized:`not allowed`,not_found:`not found`,version_conflict:`the task had changed`,conflict:`not possible now`,invalid_format:`incomplete request`},motifAutre:`refused`,via:{mcp_server:`MCP`,conversation:`Assist`},resumeEteint:`Off`,resume:(e,t)=>`${e?`Read and act`:`Read only`} · ${t} account${t===1?``:`s`}`,erreurLecture:`Could not read the assistants' status.`,reessayer:`Try again`}},modeles:{bouton:`Templates`,feuille:{titre:`Add from a template`,gerer:`Manage`,consigne:`One tap adds it right away. “Choose…” to change who or when.`,fermer:`Close`,choisir:`Choose…`,choisirAria:e=>`Choose who and when for ${e}`,vide:`No templates yet.`,creerUn:`Create a template`,envoi:`Adding…`},choisir:{pourChacun:`One each for`,ensemble:`Together`,pourGroupe:e=>`For the ${e} group`,echeance:`Due`,retour:`Back`,creerPour:e=>`Add for ${e}`,creerGroupe:e=>`Add for the ${e} group`,personne:`Choose at least one person`,segments:{aujourd_hui:`Today`,demain:`Tomorrow`,aucune:`None`,dans_n_jours:e=>`In ${e} d`}},annuler:`Undo`,depuisModele:`from a template`,enregistre:e=>`Template “${e}” saved.`,echeances:{aucune:`no due date`,aujourdhui:`today`,demain:`tomorrow`,dansJours:e=>`in ${Ze(e)}`},archive:e=>`${e} (archived)`,personne:`nobody yet`,messages:{application:Xe,annulation:(e,t)=>e?t?`Undone, except ${t} task${b(t)} already changed.`:`Undone.`:`Nothing to undo: the tasks have already been changed.`},court:{chacun:e=>`One each: ${e}`,ensemble:e=>`All together: ${e}`,groupe:e=>`${e} group, first to take it`},clair:{chacun:e=>`One task each: ${e}`,ensemble:e=>`A single task, for ${e} together`,groupe:e=>`One task for the ${e} group, taken by the first to say “It's me”`,coupDeMain:`helping hand (a star for each child)`,obligatoire:`must be done anyway, no star`,pasDeSecond:`Someone who still has theirs doesn't get a second one.`},avertissements:{projet:e=>`The ${e} project is archived: this template can't be used.`,groupe:e=>`The ${e} group is archived: this template can't be used.`,membre:e=>`${e} is archived: they will be skipped.`,aucunMembre:`No active member: this template can't be used.`},inutilisable:{projet:e=>`${e} project archived`,groupe:e=>`${e} group archived`,membres:`No active member`},parametres:{ligne:`Task templates`,ligneNombre:e=>e>1?`${e} templates`:e===1?`1 template`:`no templates`,fil:`Settings`,titre:`Task templates`,intro:`Prefilled tasks that a parent adds in one tap, from the “Templates” button or a dashboard button. They never add anything on their own.`,liste:`Template list`,nouveau:`+ New template`,deplacer:e=>`Move ${e}`,position:(e,t,n)=>`${e}: ${t} of ${n}`,archives:e=>`Archived templates (${e})`,aucun:`No templates yet: “+ New template” creates one.`},fiche:{modifier:e=>`Edit “${e}”`,nouveau:`New template`,fermer:`Close`,picto:`Icon`,titre:`Task title (and button name)`,nomDifferent:e=>`Current button name: “${e}” (it will take the title)`,pourQui:`For whom`,pour:{chacun:{libelle:`Each`,aide:`one task per person`},ensemble:{libelle:`Together`,aide:`one task for all`},groupe:{libelle:`A group`,aide:`first to take it`}},membres:`Members`,groupe:`Group`,echeance:`Due`,echeances:{aujourd_hui:`Today`,demain:`Tomorrow`,dans_n_jours:`In N days`,aucune:`None`},jours:`Number of days`,heure:`Time (optional)`,projet:`Project`,priorite:`Priority`,priorites:{normale:`Normal`,haute:`High`,basse:`Low`},nature:`Type`,natures:{obligatoire:`Must be done anyway`,coup_de_main:`Helping hand ★`},description:`Description (markdown)`,etiquettes:`Labels:`,retirerEtiquette:e=>`Remove the label ${e}`,enClair:`In plain words`,dansHA:`In Home Assistant`,boutonHA:(e,t)=>[`The button `,e,` triggers it: a dashboard button, an NFC tag or an automation, or “${t}” to Assist, if you expose the button to it.`],boutonApres:`The button will appear in Home Assistant once saved.`,boutonArchive:`No button while the template is archived.`,enregistrer:`Save`,envoi:`Sending…`,archiver:`Archive`,desarchiver:`Unarchive`,supprimer:`Delete`,confirmerSupprimer:e=>`Delete “${e}”? Tasks already added stay.`,boutonSupprimer:`Delete`,note:`Editing the template doesn't change tasks already added. Neither does deleting it.`,titreObligatoire:`Give the task a title.`,membresObligatoires:`Choose at least one member.`,groupeObligatoire:`Choose the group.`,conflit:`This template has changed in the meantime`,recharger:`Reload`,quitter:`Some changes are not saved. Discard them?`,abandonner:`Discard`,enregistreOk:`Template saved.`}},verification:{bouton:`To check`,boutonNombre:e=>`To check (${e})`,titre:`To check`,nombre:e=>`${e} task${b(e)} to check`,retour:`Back`,intro:e=>`Helping hands finished by ${S(e)}. Each star arrives when you approve.`,vide:`Nothing to check right now.`,quitterModeEnfants:`Leave kids mode to check.`,note:`A task you move to Done yourself gives the star straight away.`,qui:(e,t)=>t?`${S(e)} · ${t}`:S(e),valider:`Approve`,pasEncore:`Not yet`,motPour:e=>`A note for ${S(e)} (optional)`,motExemple:`E.g.: the glasses are missing`,aideRefus:`The card goes back to “To do”, without a star. Your note shows on it, with your avatar.`,aideMixte:e=>`${S(e)} also ${e.length>1?`lose`:`loses`} the star already earned on this task.`,retourFormulaire:`Back`,renvoyer:`Send back to do`,envoi:`Sending…`,valide:(e,t)=>`+1 star for ${S(e)} · “${t}”`,valideSansGain:e=>`“${e}” is approved.`,refuse:(e,t)=>`“${e}” is back in To do for ${S(t)}.`,aLInstant:`just now`,ilYA:e=>`${e} min ago`,marque:`To check: the star is waiting for a parent`,marqueCourte:`to check`,aRefaire:`to redo`,motDe:(e,t)=>`Note from ${e}: ${t}`,motParent:e=>`Note from a parent: ${e}`,fiche:{titre:`Helping hand to check`,texte:e=>`${S(e)} finished this helping hand. The star arrives when you approve.`,refuse:e=>e?`“Not yet”, said ${e}.`:`“Not yet”, said a parent.`}},lien:{absent:`This task is no longer on the board.`},recurrence:{ticketRecurrent:`Recurring task`,frequences:{une_fois:`Once`,jour:`Every day`,semaine:`Every week`,mois:`Every month`},desactiveIdee:`An idea repeats once approved.`,desactiveFait:`This task is done.`,desactiveColonneFait:`A card put in “Done” doesn't repeat: choose another column.`,desactiveColonneIdee:`An idea repeats once approved: choose another column.`,elleRevient:`It comes back`,bases:{dates_fixes:`On fixed dates`,apres_fin:`After it's done`},basesAide:{dates_fixes:`The bins, on Monday and Thursday`,apres_fin:`Change the sheets, 2 weeks after`},apparition:`When does the card appear?`,apparitions:{le_jour_meme:`On the day, not before`,des_que_faite:`As soon as the previous one is done`},apparitionsAide:{le_jour_meme:`Nobody can do it early.`,des_que_faite:`It waits on the board until its day.`},changementModeAide:e=>`The next card (${e}) will be created right away.`,premiereApparaitra:e=>`The first card will appear on ${e}${e.endsWith(`.`)?``:`.`}`,apparaitCeJourLa:`(appears that day)`,resumeApparition:{le_jour_meme:`; the card appears on the day`,des_que_faite:`; the next one appears as soon as the previous one is done`},aPartirDe:`From`,aPartirDeAide:`Empty: from midnight`,viderHeure:`Clear`,viderHeureAria:`Clear the appearance time`,resumeApparitionA:e=>`; the card appears on the day at ${e}`,premiereApparaitraAujourdhui:e=>`The first card will appear today at ${e}.`,siDepassee:`If it isn't done in time?`,siDepasseeChoix:{garder:`It stays, late`,retirer:`It disappears the next day`},siDepasseeAide:{garder:`The next one waits until it's done.`,retirer:`It is archived as not done. The next one comes on its day.`},resumeRetirer:`; if not done, it disappears the next day`,disparaitraTout:e=>`The late card (${e}) will disappear right away.`,ligneRetirer:`If it isn't done in time, it disappears the next day and the next one takes its place.`,intervalle:`Interval`,tousLes:e=>`Every`,unite:tt,moins:`Fewer`,plus:`More`,jours:`Days`,joursCourts:[`M`,`T`,`W`,`T`,`F`,`S`,`S`],joursLongs:[`Monday`,`Tuesday`,`Wednesday`,`Thursday`,`Friday`,`Saturday`,`Sunday`],jourDuMois:`Day of the month`,le:`On the`,duMois:`of the month`,dernierJour:`last day`,commenceLe:`Starts on`,aFaireAvant:`Due before`,aFaireAvantAide:`optional: the due time of each card`,qui:`Who does it each time`,modes:{tour_de_role:`Take turns`,ensemble:`All together`,premier:`First to take it`},membres:`People`,groupe:`Group`,ordre:`Order:`,avancer:e=>`Move ${e} up`,reculer:e=>`Move ${e} down`,sarrete:`Ends`,fins:{jamais:`Never`,le:`On a date`,apres:`After a number of times`},dateFin:`End date`,nombreFois:`Number of times`,fois:`times`,resume:`Summary and next dates`,calcul:`Working it out…`,ligneDatesFixes:`If it isn't done in time, the card stays late and isn't duplicated.`,exempleApresFin:e=>`Example: done today, it comes back on ${e}${e.endsWith(`.`)?``:`.`}`,plusAucune:`No more cards: the end has been reached.`,recalculer:`Also recalculate the open card`,recalculerAide:`Its date follows the new rule; so does who does it, if it hasn't started.`,recalculerProchaine:`Also recalculate the next card`,recalculerProchaineAide:`It isn't created yet: its date follows the new rule.`,mentionPartages:`Changes to the title, icon, project, type and description also apply to the next cards.`,colonneFixee:`A recurring task starts in “To do”.`,cetteCarte:`This card`,cetteFois:`This time`,tousLesJours:e=>e>1?`Every ${e} days`:`Every day`,toutesLesSemaines:Qe,tousLesMois:$e,leJourDuMois:et,rythmeSemaine:(e,t)=>t.length?`${Qe(e)} on ${S(t)}`:Qe(e),rythmeMois:(e,t)=>`${$e(e)} on ${et(t)}`,heureEnClair:(e,t)=>`${nt(e)}:${nt(t)}`,apresFinie:(e,t)=>`${e} ${tt(t,e)} after it's done`,avant:e=>`, before ${e}`,resumeTour:e=>`, taking turns: ${e}`,resumeEnsemble:e=>`, all together: ${e}`,resumePremier:e=>`, for the first in the ${e} group to take it`,jusquau:e=>`, until ${e}`,nFois:e=>e===1?`, once`:`, ${e} times`,erreurs:{jours:`Choose at least one day.`,membres:`Choose at least one person.`,groupe:`Choose the group that can take it.`,finDate:`Choose the end date.`,finNombre:`From 1 to 999 times.`,intervalle:`From 1 to 99.`,debut:`Choose the start date.`,heureApparition:`The card would appear after its due time: pick an earlier time, or clear the field.`},historique:(e,t)=>e?`Created by ${e} on ${t}`:`Created on ${t}`,dejaFaite:e=>e===0?`Not done yet`:e===1?`Done once already`:`Done ${e} times already`,pasFaite:e=>e===1?`Not done once`:`Not done ${e} times`,carteNumero:e=>`Card no. ${e}`,carteNumeroCourt:e=>`card no. ${e}`,prochaine:(e,t)=>t?`Next: ${e}, ${t}`:`Next: ${e}`,derniereFois:`Last time`,arretee:`Repeat stopped`,termineeLe:e=>`Repeat ended on ${e}`,terminee:`Repeat ended`,creeeParLaRepetition:`Created by the repeat`,arreter:`Stop repeating`,reprendre:`Resume repeating`,confirmerArreter:`Stop? The open card stays; the next ones won't be created.`,boutonArreter:`Stop`,confirmerSupprimer:e=>`Delete this card? The next one will be created: ${e}. To stop repeating the task, choose “Stop repeating”.`,confirmerArchiver:e=>`Archive this card? The next one will be created: ${e}. To stop repeating the task, choose “Stop repeating”.`,confirmerSupprimerJourMeme:e=>`Delete this card? The next one will appear on its day: ${e}. To stop repeating the task, choose “Stop repeating”.`,confirmerArchiverJourMeme:e=>`Archive this card? The next one will appear on its day: ${e}. To stop repeating the task, choose “Stop repeating”.`,lesDeux:e=>e===2?`both`:`all ${e}`,premierQuiLaPrend:`the first to take it`,titreParametres:`Recurring tasks`,aucune:`No recurring tasks. Choose “Every day”, “Every week” or “Every month” in a task's form.`,etats:{active:`active`,arretee:`stopped`,terminee:e=>`ended on ${e}`},arreterCourt:`Stop`,reprendreCourt:`Resume`,reprendreRegle:e=>`Resume “${e}”`,repriseAide:`Its end has been reached: choose a new end to resume it.`,repriseConflitVersion:`This repeat has changed in the meantime. Check the end, then try again.`,annuler:`Cancel`,supprimer:`Delete`,confirmerSupprimerRegle:`Delete the rule? Cards already created stay, without the repeat.`,boutonSupprimerRegle:`Delete the rule`,ouvrirCarte:`Open the card`,ouvrirCarteDe:e=>`Open the card “${e}”`,ouvrirDerniereCarte:`Open the last card`,ouvrirDerniereCarteDe:e=>`Open the last card “${e}”`,modifierRegle:`Edit the rule`,modifierRegleDe:e=>`Edit the rule “${e}”`,titreRegle:`Task rule`,aideRegle:`These settings apply to the task's next cards.`,regleDisparue:`This rule no longer exists.`,regleModifieeAilleurs:`This rule has just been changed on another screen.`},enfants:{titre:`The kids' board`,mode:`Kids mode`,maintenir:`Hold for 2 seconds to turn off`,colonnes:{idee:`My ideas`,a_faire:`To do`,en_cours:`Doing it`,en_attente:`Paused`,fait:`All done!`},deplierPause:e=>`Paused: ${e} task${b(e)}. Show the column`,replierPause:`Fold the “Paused” column`,retourAuto:`Back to automatic`,retourAutoAide:`Kids mode turns on by itself on the tablet and on the kids' view.`,actions:{commencer:`Start`,finir:`Done!`,reprendre:`Back to it`,pasMoi:`Not me`,pasMoiLong:`Not me: give the task back to the group`,bloquee:`Finish a task first`},prendre:{titre:`Who wants to do it?`,aide:`Tap your picture to take the task.`,vide:`All taken, well done!`,cestMoi:`It's me:`,sOccupe:e=>`${e} will do it`,confier:e=>`Give it to ${e}`},quiEsTuAide:(e,t=2)=>`It's ${e}. Back to “nobody” after ${t} minute${b(t)} with no tap.`,jauge:(e,t)=>`${e} task${b(e)} in progress out of ${t}`,jaugeCourte:(e,t)=>`${e}/${t}`,reperes:{etoile:`Helping hand: earns a star`,plusUneEtoile:`+1 star`,epingle:`must do`,recurrente:`Task that comes back`,demandee:`Asked for: Mum or Dad will say yes`,prixEnvie:e=>`${e} ★`,prixEnvieLong:e=>`Wish: ${e} star${b(e)}`,avec:e=>`with ${e}`,enRetard:`late`,ceSoir:`tonight`},limiteDouce:`Finish a task first`,felicitation:{etoile:`Well done! +1 star`,sansEtoile:`Well done, it's done!`,attente:`Well done! Mum or Dad will check`},verification:{papaMaman:`Mum or Dad will check`,etoileAttente:`Star waiting: a parent will check`,enAttente:e=>`${e} star${b(e)} waiting: Mum or Dad will check`,aRefaire:`to redo`,motDe:(e,t)=>`Note from ${e}: ${t}`,motParent:e=>`Note from a parent: ${e}`},etoiles:{pastille:e=>`${e} star${b(e)}: see my stars`,tirelire:e=>`${x(e)} piggy bank`,tirelireRegion:`Star piggy bank`,etoiles:`stars`,semaine:e=>`this week: ${e}`,misesDeCote:e=>`${e} set aside`,proposer:`Make a wish`,proposerLabel:(e,t)=>`Make a wish: ${e} star${b(e)}${t?`, ${t} more needed`:``}`,gratuit:`Ideas are free`,enPause:`Stars are paused.`},idee:{titre:`I have an idea`,titreEnvie:`Another wish`,fermer:`Close`,retour:`Back`,etape:(e,t)=>`Step ${e} of 3: ${t}`,etapes:[`what for`,`tell it`,`off it goes`],pourQuoi:`It's an idea for…`,pourQuoiEnvie:`It's a wish for…`,raconter:`Do you want to tell it?`,ecrire:`Or write it (a grown-up can help)`,pasOblige:`No need: the picture is enough, a parent fills in the rest.`,envoyer:`Send it`,envoi:`Sending…`,partie:`Your idea is on its way!`,partieEnvie:`Your wish is on its way!`,regarder:`Mum or Dad will look at it.`,uneAutre:`Another idea`,retourTableau:`Back to the board`,retourEtoiles:`Back to my stars`,prix:e=>`It costs ${e} star${b(e)}`,manque:e=>`${e} more star${b(e)} needed`,fermee:`The idea box is closed.`},mesEtoiles:{titre:`My stars`,titreDe:e=>`${x(e)} stars`,retour:`Back`,choisir:`Which child's stars?`,grille:(e,t)=>`${e} star${b(e)} to spend${t?`, ${t} set aside`:``}`,semaine:e=>`This week: +${e}`,reserve:e=>`${e} star${b(e)} set aside for your request`,commentGagner:`How I earn them`,regleCoup:`A finished helping hand = 1 star`,regleOblig:`Homework, music practice: must be done anyway, no star`,proposer:`Make a wish`,choisirEnvie:`Pick a wish`,choisirEnvieLabel:(e,t)=>`Pick a wish: from ${e} star${b(e)}${t?`, ${t} more needed`:``}`,parentSansBouton:`Only a child makes a wish, from their screen or the tablet.`,insuffisantes:e=>`${e} more star${b(e)} needed.`},aValider:{bouton:`To approve`,boutonNombre:e=>`To approve (${e})`,titre:`Ideas to approve`,retour:`Back`,vide:`Nothing to approve.`,ideeDe:e=>`${x(e)} idea`,envieDe:(e,t)=>`${x(e)} wish · ${t} star${b(t)}`,parAutomatisation:`Idea from an automation`,ideeProposee:`Suggested idea`,valider:`Approve`,ecarter:`Dismiss`,ouvrir:`Open`,nature:`Type on approval`,natureEtoile:`Helping hand ★`,natureEpingle:`Must be done anyway`,oui:`Yes`,pasMaintenant:`Not now`,ouiAide:(e,t)=>`${e} star${b(e)} will be taken from ${x(t)} piggy bank`,nonAide:(e,t)=>`The ${e} star${b(e)} go${e===1?`es`:``} back to ${t}`,confirmerEcart:(e,t,n)=>n?`Dismiss this wish? ${e>1?`The ${e} stars will go back`:`The star will go back`} to ${t}.`:`Dismiss this wish?`,ouiEcarter:`Yes, dismiss`},envies:{titre:`Pick a wish`,retour:`Back`,tirelire:`My piggy bank`,region:`Wishes from Mum and Dad`,tuile:(e,t,n,r)=>`${e}, ${t} star${b(t)}${n?`, requested`:r>0?`, ${r} more needed`:``}`,demandee:`Requested`,encore:e=>`${e} more`,autre:`I have another wish`,autreAide:e=>`A wish you write costs ${e} star${b(e)}`,confirmer:`I'm asking for it!`,envoi:`Sending…`,coute:(e,t)=>`Costs ${e} star${b(e)}${t>0?`, ${t} more needed`:``}`,demande:`Asked!`,direOui:`Mum or Dad will say yes.`,misesDeCote:e=>`${e} star${b(e)} set aside`,retourListe:`Back to my wishes`,aucune:`No wishes offered yet.`},limite:{jetons:(e,t)=>e>0?`${e} wish${e===1?``:`es`} left today, out of ${t}`:`No wishes left today`,fini:`That's all for today, come back tomorrow!`,finiCourt:`that's all for today`,tuile:(e,t)=>`${e}, ${t} star${b(t)}, that's all for today`,proposer:`Make a wish: that's all for today`,choisir:`Pick a wish: that's all for today`}},enviesParents:{titre:`Wishes`,bouton:`Wishes`,mesTaches:`My tasks`,intro:`What the children can treat themselves to with their stars.`,aRepondre:`To answer`,aRepondreAria:e=>e?`${e} wish${e===1?``:`es`} to answer`:`no wish to answer`,rien:`Nothing to answer for now.`,proposees:`Offered wishes`,gerer:`Manage`,triees:`Sorted by price, as on the tablet.`,prixCourt:e=>`${e} ★`,fermer:`Close`,ajouterPour:(e,t)=>`Add · ${e} star${b(e)}, ${t?`for ${S(t)}`:`for everyone`}`,ajouteeVue:(e,t,n)=>`"${e}" added, for ${t} star${b(t)}.${n.length?` ${S(n)} can see it.`:``}`},carteMurale:{titre:`Kanban`,ouvrirKanban:`Open the Kanban`,modifierDansKanban:`Edit in the Kanban`,apercuLectureSeule:`Preview: read only`,referencesIntrouvables:`A project, person or group on this card no longer exists: check its configuration.`},editeurCarte:{titre:`Family Kanban card`,rubriques:{affichage:`Display`,vue:`Starting view`,filtres:`Filters`,colonnes:`Columns`,modeEnfants:`Kids mode`,tablette:`Tablet`},titreCarte:`Title`,titreAide:`Leave empty for a card with no title.`,taille:`Size`,tailles:{confortable:`Comfortable`,compacte:`Compact`},vues:{depart:`Like the panel`,globale:`All`,projet:`By project`,personne:`By person or group`},departAide:`“My tasks”, or the Kids group on the shared screen.`,vueEnregistree:`Start from a saved view`,choisirVue:`Choose a view…`,aucuneVue:`No saved views on this account.`,copiee:e=>`Copied from the view “${e}”. Changing that view later doesn't change the card.`,projets:`Projects`,projetsAide:`No project ticked: all projects.`,personnes:`People`,personnesAide:`For the by-person view; the group, if chosen, comes first.`,groupe:`Group`,aucunGroupe:`None`,regroupement:`Grouping`,regroupements:{aucun:`None`,projet:`By project`,personne:`By person`},auMoinsUne:`At least one column.`,modes:{auto:`Automatic`,oui:`Yes`,non:`No`},modeAide:`Automatic: on for the shared screen and for the kids' view.`,disposition:`Layout`,dispositions:{un_enfant:`One child at a time`,couloirs:`All the kids`},dispositionAide:`When a child acts. A parent always sees all the kids.`,retour:`Automatic return (minutes)`,retourAide:`If nobody touches the card for this long, it goes back to its starting view and, on the shared screen, to “Who are you?”.`,retourInvalide:`A whole number of minutes, from 1 to 30.`,introuvable:`(not found)`,cleInconnue:e=>`Unknown key ignored: ${e}`,chargement:`Reading projects and people…`,injoignable:`The Kanban can't be reached: the lists of projects and people can't be read. Everything else can be set here, or in YAML.`},unEnfant:{mesTaches:`My tasks`,vide:`Nothing to do for now. Look at what's up for grabs!`,fini:`Done:`,ideesAttendent:e=>e>1?`${e} ideas waiting for a yes`:`${e} idea waiting for a yes`,cestMoi:`It's me!`,aide:`If nobody touches the screen for a while, the tablet goes back to “Who are you?”.`,etats:{en_cours:`Doing it`,a_faire:`To do`,en_attente:`Paused`}},temps:{aujourdhui:`today`,demain:`tomorrow`,hier:`yesterday`,aHeure:(e,t)=>`${e} at ${t}`},grammaire:{enumerer:S},markdown:{coche:`done`,nonCoche:`to do`},langues:{noms:{fr:`French`,en:`English`}},donnees:{pictos:{jouets:`Toys`,dents:`Teeth`,lit:`Bed`,table:`Table`,linge:`Laundry`,animal:`Pet`,chien:`Dog`,devoirs:`Homework`,cartable:`School bag`,instrument:`Instrument`,courses:`Shopping`,menage:`Cleaning`,vaisselle:`Dishes`,poubelles:`Bins`,douche:`Shower`,bain:`Bath`,habits:`Clothes`,plantes:`Plants`,cuisine:`Cooking`,voiture:`Car`,sport:`Sport`,dessin:`Drawing`,bricolage:`DIY`,appel:`Phone call`,cadeau:`Present`,vacances:`Holidays`,medicament:`Medicine`,dentiste:`Dentist`},avatars:{renard:`Fox`,ours:`Bear`,chat:`Cat`,lapin:`Rabbit`,panda:`Panda`,grenouille:`Frog`,poussin:`Chick`,koala:`Koala`,chien:`Dog`,souris:`Mouse`,pingouin:`Penguin`,hibou:`Owl`},envies:{histoire:`An extra story tonight`,dessert:`Choose dessert`,film:`Pick the Friday film`,parc:`A trip to the park with Mum or Dad`,gouter:`Choose the afternoon snack`,jeu_video:`Fifteen minutes of video games`,pizza:`Homemade pizza on Saturday`,copine:`Invite a friend over`},idees:{jouer:`Play`,sortir:`Go out`,manger:`Eat`,film:`A film`,dessiner:`Draw`,animal:`An animal`,maison:`The house`,autre:`Something else`},icones:{broom:`broom cleaning sweep housework`,vacuum:`vacuum hoover cleaning housework`,"spray-bottle":`spray cleaning windows housework`,"washing-machine":`washing machine laundry wash clothes`,"tumble-dryer":`tumble dryer laundry`,hanger:`hanger clothes tidy`,"tshirt-crew":`t-shirt clothes`,"shoe-sneaker":`shoes trainers sneakers`,iron:`ironing iron laundry`,dishwasher:`dishwasher dishes washing up`,"silverware-fork-knife":`cutlery table meal lay the table`,"silverware-clean":`clean dishes cutlery`,"pot-steam":`cooking pan meal`,"chef-hat":`cooking cook`,"food-apple":`apple fruit snack`,food:`meal eat food`,"bread-slice":`bread bakery breakfast`,cup:`cup drink`,coffee:`coffee`,fridge:`fridge refrigerator groceries`,cart:`shopping trolley groceries supermarket`,basket:`basket shopping groceries`,shopping:`shopping bag groceries`,store:`shop store`,"trash-can":`bin rubbish trash`,recycle:`recycling sorting bin`,"delete-empty":`empty the bin`,bed:`bed bedroom sleep`,"bed-king":`double bed bedroom`,sleep:`sleep nap`,toothbrush:`toothbrush teeth brush`,"toothbrush-electric":`electric toothbrush teeth`,tooth:`tooth teeth dentist`,shower:`shower wash`,bathtub:`bath bathtub`,"hand-wash":`hand washing hands`,toilet:`toilet loo potty`,"hair-dryer":`hair dryer hair`,"content-cut":`scissors haircut cut`,pill:`medicine pill health`,"medical-bag":`first aid kit health doctor`,"hospital-box":`doctor health`,stethoscope:`doctor GP`,bandage:`plaster bandage graze`,thermometer:`thermometer fever temperature`,"book-open-variant":`book reading read`,"book-education":`textbook school homework`,bookshelf:`bookshelf books`,library:`library books`,school:`school class`,"bag-personal":`school bag backpack rucksack`,pencil:`pencil write`,"lead-pencil":`pencil drawing`,notebook:`notebook exercise book homework`,calculator:`calculator maths sums`,abacus:`abacus counting`,alphabetical:`alphabet letters reading`,translate:`language english translation`,flask:`science experiment`,earth:`earth geography planet`,palette:`painting drawing colours`,brush:`paintbrush painting`,draw:`drawing draw`,"scissors-cutting":`cutting out crafts scissors`,piano:`piano instrument music practice`,"guitar-acoustic":`guitar instrument music`,violin:`violin instrument music`,music:`music song`,microphone:`singing microphone`,headphones:`headphones listen`,soccer:`football ball sport`,basketball:`basketball ball sport`,tennis:`tennis racket sport`,swim:`swimming pool swim`,bike:`bike bicycle cycling`,run:`running run sport`,"dance-ballroom":`dance dancing`,karate:`judo karate martial arts sport`,horse:`horse riding pony`,skateboard:`skateboard skating`,"gamepad-variant":`video games console controller`,puzzle:`puzzle jigsaw game`,"cards-playing":`cards board game`,"dice-5":`dice board game`,"chess-knight":`chess game`,"toy-brick":`lego bricks toys`,"teddy-bear":`teddy bear soft toy toys cuddly`,kite:`kite play`,television:`tv television film cartoon`,movie:`film movie cinema`,popcorn:`popcorn cinema`,cat:`cat pet`,dog:`dog pet walk`,"dog-side":`dog walk`,fish:`fish aquarium`,rabbit:`rabbit pet`,bird:`bird pet`,paw:`paw pet feed`,bone:`bone dog`,sprout:`sprout plant garden`,flower:`flower garden`,"watering-can":`watering can water plants`,tree:`tree garden`,leaf:`leaves rake garden`,grass:`grass lawn`,mower:`lawn mower mow lawn`,shovel:`shovel spade garden`,hammer:`hammer diy`,"hammer-wrench":`tools diy repair fix`,wrench:`spanner wrench repair diy`,screwdriver:`screwdriver diy`,"saw-blade":`saw diy`,"format-paint":`paint painting walls decorate`,lightbulb:`light bulb light`,"power-plug":`plug electricity socket`,water:`water`,"water-pump":`plumbing leak`,"pipe-wrench":`plumber plumbing`,home:`home house`,"home-variant":`home house`,sofa:`sofa living room`,door:`door`,"window-closed":`window windows`,garage:`garage`,key:`key keys`,car:`car`,"car-wash":`car wash clean the car`,"gas-station":`petrol fuel fill up`,bus:`bus transport`,train:`train travel`,airplane:`plane flight travel holidays`,"bag-suitcase":`suitcase luggage travel`,beach:`beach holidays seaside`,tent:`camping tent`,map:`map travel`,passport:`passport papers`,calendar:`calendar date`,"calendar-check":`appointment diary`,"clock-outline":`time clock`,alarm:`alarm clock alarm`,bell:`bell reminder`,phone:`phone call ring`,email:`email mail letter`,mailbox:`letter box post`,"file-document":`papers document paperwork`,cash:`money cash pay`,"piggy-bank":`piggy bank savings`,"credit-card":`bank card credit card pay`,gift:`present gift birthday`,"cake-variant":`cake birthday`,"party-popper":`party celebration`,balloon:`balloon party`,heart:`heart love`,star:`star`,"emoticon-happy":`happy smile`,"hand-heart":`help helping hand`,"account-group":`family group`,"baby-face":`baby`,"baby-carriage":`pram pushchair baby`,"human-male-child":`child kid`,"weight-lifter":`sport weights gym`,meditation:`calm yoga`,church:`church`,"hospital-building":`hospital`,laptop:`laptop computer`,cellphone:`mobile phone smartphone`,printer:`printer print`,camera:`camera photo`,umbrella:`umbrella rain`,"weather-sunny":`sun sunny weather`,snowflake:`snow winter`,"pine-tree":`christmas tree fir`,candle:`candle`}}};function it(e){return/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`d'${e}`:`de ${e}`}function C(e){return e.length<=1?e.join(``):`${e.slice(0,-1).join(`, `)} et ${e[e.length-1]}`}function at(e){if(e.pour===`groupe`)return e.groupeCree?`« ${e.nom} » créé pour le groupe ${e.groupe}.`:`Rien de créé : le groupe ${e.groupe} l'a déjà.`;let t=e.sautes.length===1,n=e.pour===`ensemble`?t?`l'a déjà`:`l'ont déjà`:t?`a déjà le sien`:`ont déjà le leur`,r=e.sautes.length?`${C(e.sautes)} ${n}.`:``;if(!e.crees.length)return`Rien de créé : ${r}`;let i=e.pour===`ensemble`&&e.crees.length>1?`, ensemble`:``,a=`« ${e.nom} » créé pour ${C(e.crees)}${i}.`;return r?`${a} ${r}`:a}var ot=e=>e>1?`Toutes les ${e} semaines`:`Toutes les semaines`,st=e=>e>1?`Tous les ${e} mois`:`Tous les mois`,ct=e=>e===-1?`le dernier jour`:e===1?`le 1er`:`le ${e}`,lt={titre:`Kanban familial`,colonnes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`En attente`,fait:`Fait`},colonnesCourtes:{idee:`Idées`,a_faire:`À faire`,en_cours:`En cours`,en_attente:`Attente`,fait:`Fait`},indications:{idee:`à valider`},vues:{globale:`Globale`,projet:`Par projet`,personne:`Par personne`,mesTaches:`Mes tâches`,menu:`Vues`,choisir:`Vue affichée`,enregistrer:`Enregistrer la vue actuelle…`,nom:`Nom de la vue`,valider:`Enregistrer`,ouvrir:`Ouvrir`,epingler:`Épingler`,desepingler:`Désépingler`,supprimer:`Supprimer`,aucune:`Aucune vue enregistrée.`,nomVide:`Donnez un nom à la vue.`,nomLong:`40 caractères au plus.`,tropDeVues:`20 vues au plus : supprimez-en une d'abord.`,nonEnregistree:`Vue non enregistrée.`,fermer:`Fermer`},filtres:{groupe:`Filtres`,projets:`Projets`,personnes:`Personnes`,toutLeMonde:`Tout le monde`,regrouper:`Regrouper`,aucun:`Aucun`,projet:`Projet`,personne:`Personne`,rechercher:`Rechercher un ticket`,afficher:`Afficher`,tousLesProjets:`Tous les projets`,projetsDeLaCarte:e=>`Projet${e.length>1?`s`:``} : ${e.join(`, `)}`,couloirs:`Couloirs`,parPersonne:`Par personne`},filtrer:{bouton:e=>e?`Filtrer · ${e}`:`Filtrer`,boutonLu:e=>e?`Filtrer, ${e} filtre${e>1?`s`:``} actif${e>1?`s`:``}`:`Filtrer`,titre:e=>`Filtrer « ${e} »`,compteur:(e,t)=>`${e} tâche${e>1?`s`:``} sur ${t}`,toutEffacer:`Tout effacer`,voir:e=>e?`Voir ${e} tâche${e>1?`s`:``}`:`Aucune tâche`,fermer:`Fermer les filtres`,retirer:e=>`Retirer le filtre ${e}`,actifs:`Filtres actifs`,mot:`Un mot du titre ou une étiquette`,motPuce:e=>`« ${e} »`,projet:`Projet`,personne:`Personne`,priorite:`Priorité`,echeance:`Échéance`,nature:`Nature`,etiquettes:`Étiquettes`,echeances:{en_retard:`En retard`,aujourdhui:`Aujourd'hui`,sept_jours:`7 prochains jours`,sans_date:`Sans date`},vide:`Aucune tâche ne correspond aux filtres.`,videColonne:`Aucune tâche ici avec ces filtres.`,masque:{cree:`Créé, mais masqué par les filtres`,enregistre:`Enregistré, mais masqué par les filtres`,deplace:`Déplacé, mais masqué par les filtres`,fait:`C'est fait, mais le ticket est masqué par les filtres`,modele:e=>e>1?`${e} sont masqués par les filtres.`:`Masqué par les filtres.`}},carte:{prioritaire:`Prioritaire`,enRetard:`En retard`,aPrendre:`à prendre`,proposeePar:e=>`Proposée par ${e}`,ideeProposee:`Idée proposée`,relance:e=>`relance le ${e}`,aRelancer:e=>`à relancer depuis le ${e}`,faitLe:e=>`fait le ${e}`,avec:e=>`avec ${e}`,plus:e=>`+${e}`,projetInconnu:`Projet inconnu`,archive:`archivé`,envoi:`Envoi…`,ouvrir:e=>`${e} : ouvrir l'aperçu`},actions:{prendre:`Je m'en occupe`,prendreEcran:`C'est moi !`,rendre:`Je le rends`,rendreEcran:`Pas moi`,valider:`Valider`,ecarter:`Écarter`,go:`Go`,goLong:`Commencer`,fini:`Fini`,finiLong:`Marquer comme fait`,deplacerVers:`Déplacer vers…`,fermer:`Fermer`,annuler:`Annuler`},confirmation:{titre:`Écarter cette idée ?`,texte:`Elle sera archivée.`},attente:{titre:e=>`Mettre en attente : ${e}`,motif:`Motif`,exemple:`Plombier le 4 déc.`,relance:`Relancer le`,valider:`Mettre en attente`,motifObligatoire:`Le motif est obligatoire.`},apercu:{titre:`Aperçu du ticket`,projet:`Projet`,statut:`Statut`,assignes:`Responsables`,groupe:`Groupe`,priorite:`Priorité`,echeance:`Échéance`,attente:`En attente`,relance:`Relance`,etiquettes:`Étiquettes`,description:`Description`,creePar:e=>`Créé par ${e}`,creeParAutomatisation:`Créé par une automatisation`,aRelancer:`à relancer`,creeLe:e=>`Créé le ${e}`,majLe:e=>`Modifié le ${e}`,faitLe:e=>`Fait le ${e}`,priorites:{basse:`Basse`,normale:`Normale`,haute:`Haute`},groupeAPrendre:e=>`${e} · à prendre`,personne:`Personne`,disparu:`Ce ticket n'est plus sur le tableau.`},personne:{aPrendre:e=>`À prendre par le groupe ${e}`,aPrendreAide:`Le premier qui clique en devient responsable.`,aValider:`À valider`,rienAValider:`Rien à valider.`,ideeDe:e=>/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Idée d'${e}`:`Idée de ${e}`,enCours:(e,t)=>`${e} en cours sur ${t}`,resumePartie:{en_cours:e=>`${e} en cours`,a_faire:e=>`${e} à faire`,en_attente:e=>`${e} en attente`},aPrendreCouloir:e=>`${e} · à prendre`,sansResponsable:`Sans responsable`},projet:{onglets:`Projet affiché`,resume:(e,t)=>`${e} ticket${e>1?`s`:``} · ${t} idée${t>1?`s`:``} à valider`,avancement:`Avancement`,faits:(e,t)=>`${e} / ${t} faits`,aucun:`Aucun projet.`},mobile:{menu:`Menu de Home Assistant`,colonnes:`Colonnes`,vide:`Rien ici pour l'instant.`},compteur:(e,t)=>`${e} ticket${e>1?`s`:``} · Fait : ${t}`,faitsRecents:e=>e>1?`${e} derniers jours`:`${e} dernier jour`,faitsTous:`tous`,indicationFait:e=>`${e} jour${e>1?`s`:``}`,etat:{chargement:`Chargement du tableau…`,deconnecte:`Connexion perdue · reconnexion…`,indisponible:`Kanban indisponible`,nonCharge:`Le Kanban familial n'est pas chargé dans Home Assistant.`,sessionExpiree:`Session expirée : rechargez la page.`},bandeaux:{lectureSeule:`Lecture seule : votre compte n'est lié à aucun membre.`,lectureSeuleArchive:`Lecture seule : votre membre est archivé ; un parent peut le réactiver.`,sansMembre:`Vous n'êtes lié à aucun membre : « Mes tâches » n'est pas disponible.`,nouvelleVersion:`Une nouvelle version du Kanban est disponible.`,recharger:`Recharger`,protocole:`Version du serveur incompatible : rechargez la page.`},ecran:{quiEsTu:`Qui es-tu ?`,note:`Écran partagé : ce que tu fais ensuite est noté à ton nom.`,taches:e=>`${e} tâche${e>1?`s`:``}`,aucunEnfant:`Aucun enfant n'est encore enregistré. Un parent peut en ajouter dans les Paramètres.`,tuEs:e=>`Tu es ${e}`,pasMoi:`Ce n'est pas moi`},erreurs:{refusee:`Action refusée`,limite:`Limite atteinte`,conflitVersion:`Ticket modifié ailleurs`,conflitVersionTexte:`Ce ticket vient d'être modifié sur un autre écran. Il a été remis à jour : recommencez si besoin.`,impossible:`Action impossible`,introuvable:`Introuvable`,indisponible:`Kanban indisponible`,connexionPerdue:`Connexion perdue`,deplacementPerdu:`Le déplacement n'a pas été enregistré.`,actionPerdue:`L'action n'a pas été enregistrée.`,erreur:`Erreur`,inattendue:`Erreur inattendue.`,glissementAnnule:`Ce ticket vient d'être modifié sur un autre écran.`,limiteMessage:e=>`Limite atteinte : ${e} ticket${e>1?`s`:``} en cours au maximum.`,serveur:{unauthorized:`Vous n'avez pas le droit de faire cela.`,invalid_format:`Certains champs ne sont pas valides.`,conflict:`C'est impossible pour l'instant.`,not_found:`Introuvable : il a peut-être été supprimé.`,limite_en_cours:`Termine d'abord une tâche : la limite d'en-cours est atteinte.`,etoiles_insuffisantes:e=>`Il manque ${e} étoile${e>1?`s`:``}.`,limite_envies:`C'est tout pour aujourd'hui, reviens demain !`,autre:`C'est impossible pour l'instant.`}},notifications:{fermer:`Fermer le message`,region:`Messages`,regionInfo:`Informations`},archives:{mot:`archivé`,mention:e=>`${e} (archivé)`},panneaux:{toutReduire:`Tout réduire`,toutOuvrir:`Tout ouvrir`,reduireColonne:e=>`Réduire la colonne ${e}`,ouvrirColonne:(e,t)=>`Ouvrir la colonne ${e}, ${t}`,reduireCouloir:e=>`Réduire le couloir ${e}`,ouvrirCouloir:e=>`Ouvrir le couloir ${e}`,tickets:e=>e===0?`aucun ticket`:e===1?`1 ticket`:`${e} tickets`,ecrans:e=>e===0?`aucun écran`:e===1?`1 écran`:`${e} écrans`,parents:e=>e===0?`aucun parent`:e===1?`1 parent`:`${e} parents`,regles:e=>e===0?`aucune règle`:e===1?`1 règle`:`${e} règles`,options:`Langue, limites, étoiles et envies`,erreur:`Erreur à voir`},natures:{obligatoire:`Obligatoire`,coup_de_main:`Coup de main`,coupDeMainEtoile:`Coup de main ★`,choisiParUnParent:`choisie par un parent`,etoile:`Coup de main`,etoileTitre:`Coup de main : rapporte une étoile à l'enfant qui le finit`},creation:{nouveauTicket:`Nouveau ticket`,jaiUneIdee:`J'ai une idée`,plusColonne:e=>`Nouveau ticket dans ${e}`,ideeColonne:`Proposer une idée`,flottant:`Nouveau ticket`},fiche:{enregistrerCommeModele:`Enregistrer comme modèle`,titreFiche:`Ticket`,fermer:`Fermer la fiche`,titre:`Titre`,titreExemple:`Réparer la fuite du lavabo`,colonne:`Colonne`,motif:`En attente de quoi ? (obligatoire)`,motifExemple:`Plombier le 4 décembre`,relance:`Relancer le`,assignes:`Assigné à`,ouGroupe:`ou un groupe`,projet:`Projet`,archive:`archivé`,echeance:`Échéance`,heure:`Heure`,priorite:`Priorité`,nature:`Nature`,natureAide:`seul un coup de main rapporte une étoile à l'enfant qui le finit`,natureProjet:(e,t)=>`Prérempli avec celle du projet (${e} : ${t.toLowerCase()}). Réservé aux parents.`,natureIdee:`Valeur du projet, appliquée à la validation. Réservé aux parents.`,natureTicket:`Réservé aux parents.`,picto:`Picto`,pictoAide:`facultatif : à côté du titre sur les cartes, en grand en mode enfants`,chercherIcone:`Chercher une icône`,aucun:`Aucun`,pictoChoisi:`Picto du ticket`,pictoActuel:e=>`Picto actuel : ${e}`,repeter:`Répéter`,bientot:`bientôt`,description:`Description`,ecrire:`Écrire`,apercu:`Aperçu`,apercuVide:`Rien à afficher.`,etiquettes:`Étiquettes`,ajouterEtiquette:`+ Ajouter`,nouvelleEtiquette:`Nouvelle étiquette`,retirerEtiquette:e=>`Retirer l'étiquette ${e}`,historique:(e,t,n,r=!1)=>`${e?`Créé par ${e} le ${t}`:r?`Créé par une automatisation le ${t}`:`Créé le ${t}`} · Modifié le ${n}`,enregistrer:`Enregistrer`,annuler:`Annuler`,supprimer:`Supprimer`,archiver:`Archiver`,valider:`Valider`,ecarter:`Écarter`,envoi:`Envoi…`,modifieAilleurs:`Ce ticket vient d'être modifié sur un autre écran.`,nonEnregistre:`Vos changements n'ont pas été enregistrés.`,recharger:`Recharger`,votreTexte:`Votre texte (à recopier si besoin)`,disparu:`Ce ticket n'est plus sur le tableau.`,connexionPerdue:`Connexion perdue : le ticket n'a pas été enregistré.`,droitsChanges:`Vos droits ont changé : la fiche s'est fermée sans rien enregistrer.`,choixIdee:`Ce que tu proposes`,cestUneIdee:`C'est une idée`,jeMenOccupe:`Je m'en occupe`,ideePartie:`Ton idée est partie ! Un parent va la regarder.`,ticketCree:`C'est noté !`,confirmer:{ecarter:`Écarter cette idée ? Elle sera archivée.`,archiver:`Archiver ce ticket ? Il quitte le tableau et reste dans l'historique.`,supprimer:`Supprimer définitivement ce ticket ? Préférez Archiver pour garder l'historique.`,boutonEcarter:`Écarter`,boutonArchiver:`Archiver`,boutonSupprimer:`Supprimer définitivement`,abandonner:`Abandonner les changements ?`,boutonAbandonner:`Abandonner`},erreurs:{titreVide:`Le titre est obligatoire.`,motifVide:`Le motif est obligatoire en attente.`,heureSansDate:`Une heure demande une date.`,picto:`Un seul émoji, ou une icône mdi:nom.`,projetVide:`Choisissez un projet.`,tropLong:e=>`${e} caractères au plus.`,tropEtiquettes:e=>`${e} étiquettes au plus.`,etiquetteLongue:e=>`${e} caractères au plus par étiquette.`}},icones:{titre:`Chercher une icône`,recherche:`Rechercher (balai, dents, chien…)`,aucune:`Aucune icône trouvée.`,utiliser:e=>`Utiliser ${e}`,picker:`Toutes les icônes de Home Assistant`},parametres:{entree:`Paramètres`,titre:`Paramètres du Kanban`,reserve:`Réservé aux parents`,retour:`← Tableau`,archiver:`Archiver`,reactiver:`Réactiver`,ouvertsAReassigner:`Tickets ouverts à réassigner ou à finir :`,etAutres:e=>`… et ${e} autre${e>1?`s`:``}`,archives:{titre:`Archivés`,membres:`Membres`,groupes:`Groupes`,aide:`Un membre ou un groupe archivé n'apparaît plus dans les choix. Son historique reste.`,reactiverNom:e=>`Réactiver ${e}`},refuses:`Paramètres réservés aux parents.`,chargement:`Chargement des comptes…`,erreurComptes:`Impossible de lire les comptes Home Assistant.`,enregistrer:`Enregistrer`,annuler:`Annuler`,supprimer:`Supprimer`,modifier:`Modifier`,nomVide:`Le nom est obligatoire.`,membres:{titre:`Membres`,ajouter:`+ Ajouter un membre`,nouveau:`Nouveau membre`,prenom:`Prénom`,prenomVide:`Le prénom est obligatoire.`,role:`Rôle`,parent:`Parent`,enfant:`Enfant`,couleur:`Couleur`,couleurLibre:`Autre couleur`,avatar:`Avatar`,initiales:`Initiales`,avatarActuel:`Avatar actuel`,kawaii:`Avatars kawaii`,kawaiiAide:`Le cercle prend la couleur du membre.`,personne:`Personne Home Assistant`,aucune:`Aucune`,personneTexte:`person.nom (facultatif)`,compte:`Compte Home Assistant`,aucunCompte:`Aucun`,sansCompte:`Pas de compte, utilise la tablette`,enfantSansCompte:`Les enfants n'ont pas de compte : ils utilisent l'écran partagé.`,delier:`Délier`,lieA:e=>`Lié au compte ${e}`,soiMeme:`C'est votre membre : rôle, compte et suppression sont bloqués.`,historique:`A un historique : archivez-le plutôt.`,historiqueAide:`Archivez-le plutôt : il disparaît des choix, son historique reste et vous pourrez le réactiver.`,confirmerArchivage:e=>`Archiver ${e} ? Ce membre disparaît des choix et ses capteurs sont retirés. Son historique reste ; vous pourrez le réactiver.`,soiArchiver:`C'est votre membre : vous ne pouvez pas l'archiver.`,confirmerSuppression:e=>`Supprimer ${e} ?`,modifierNom:e=>`Modifier ${e}`,telephones:e=>`Notifications : ${e} téléphone${e>1?`s`:``}`,aucunTelephone:`Notifications : aucun téléphone`,raisons:{ecran:`écran partagé`,desactive:`désactivé`,lie:`déjà lié à un membre`,inexistant:`inexistant`}},groupes:{titre:`Groupes`,creer:`+ Créer un groupe`,nom:`Nom`,membres:`Membres`,regles:{parent:`automatique : rôle Parent`,enfant:`automatique : rôle Enfant`,tous:`automatique`,libre:`choisis`},parDefaut:`Groupe par défaut : seul son nom se change.`,confirmerSuppression:e=>`Supprimer le groupe ${e} ?`,refusAide:`Réassignez ses tickets, ou archivez le groupe.`,confirmerArchivage:e=>`Archiver le groupe ${e} ? Il disparaît des choix ; ses membres ne changent pas. Vous pourrez le réactiver.`,modifierNom:e=>`Modifier le groupe ${e}`},projets:{titre:`Projets`,nouveau:`+ Nouveau projet`,nom:`Nom`,icone:`Icône`,couleur:`Couleur`,ouverts:e=>`${e} ouvert${e>1?`s`:``}`,archive:`archivé`,natureParDefaut:`Tâches par défaut`,natureLibelle:e=>`Nature par défaut des tâches du projet ${e}`,note:`La nature par défaut préremplit chaque nouveau ticket du projet ; un parent peut la changer ticket par ticket. Seuls les coups de main rapportent des étoiles aux enfants.`,archiver:`Archiver`,desarchiver:`Désarchiver`,archiverPlutot:`Archiver ce projet`,entite:e=>`Liste Home Assistant : ${e}`,confirmerSuppression:e=>`Supprimer le projet ${e} ?`,modifierNom:e=>`Modifier le projet ${e}`},options:{titre:`Options`,ecrans:`Écrans partagés`,comptesDeclares:`Comptes déclarés`,aucunCompte:`Aucun compte disponible.`,compteEcran:`écran partagé · droits d'un enfant`,compteLecteur:`non administrateur · lecture seule`,nonConforme:e=>`non conforme : ${e}`,raisons:{inexistant:`inexistant`,desactive:`désactivé`,systeme:`compte système`,admin:`administrateur`,lie:`lié à un membre`},confirmerAjout:e=>`Déclarer ${e} écran partagé ? Il aura les droits d'un enfant et agira au nom de l'enfant choisi.`,confirmerRetrait:e=>`Retirer ${e} des écrans partagés ? Il ne pourra plus que lire le tableau.`,confirmerRetraitAdmin:e=>`Retirer ${e} des écrans partagés ? Il retrouvera les droits d'un parent (administrateur Home Assistant).`,confirmerRetraitLie:(e,t)=>`Retirer ${e} des écrans partagés ? Il retrouvera les droits de ${t}.`,confirmer:`Confirmer`,droits:`Droits`,droitsTexte:`Ceux d'un enfant : proposer une idée, prendre et déplacer ses tickets.`,quiAgit:`Qui agit`,quiAgitTexte:`L'enfant qui touche son avatar (« C'est moi »). C'est son nom qui reste dans l'historique.`,rappel:`Seuls les parents ont un compte Home Assistant. Tout parent gère les membres, groupes, projets et réglages, même s'il n'est pas administrateur de Home Assistant. Un administrateur non lié à un membre est traité comme un parent ; tout autre compte non lié ne peut que lire.`,enfantsCreent:`Les enfants créent des tickets directement`,enfantsCreentAide:`Désactivé par défaut : leurs ajouts arrivent dans Idées.`,faitsVisibles:`Tickets faits visibles pendant`,faitsVisiblesAide:`Puis ils passent dans l'historique.`,faitsTousVisibles:`Les tickets faits restent visibles.`,jours:e=>e>1?`jours`:`jour`,limite:`Limite d'en-cours des enfants`,limiteAide:`Pour les enfants seulement. Un parent peut la dépasser.`,parEnfant:`par enfant`,borne:(e,t)=>`Entre ${e} et ${t}.`,boite:`Boîte à idées`,boiteAide:`Tout le monde propose, un parent valide ou écarte.`,etoiles:`Étoiles en mode enfants`,etoilesAide:`Un coup de main fini rapporte une étoile. Chaque enfant ne voit que les siennes.`,prixEnvie:`Prix d'une envie écrite par un enfant`,prixEnvieAide:`Quand un enfant écrit sa propre envie (« J'ai une autre envie »). C'est l'ancien « Prix d'une envie ».`,prixEtoiles:e=>`${e} étoile${e>1?`s`:``}`,moinsCher:`Moins cher`,plusCher:`Plus cher`,langue:`Langue`,langueAuto:`Comme Home Assistant`,langueAideAuto:e=>`Panneau, carte murale et notifications. Chaque compte suit la langue de son profil Home Assistant (ici : ${e}).`,langueAideNotifications:e=>`Les notifications suivent la langue du système Home Assistant (ici : ${e}).`,langueAideForcee:e=>`Panneau, carte murale et notifications, en ${e} pour toute la famille, quel que soit le profil.`},tirelires:{titre:`Tirelires`,aide:`Les étoiles se gagnent toutes seules. Un parent corrige un solde, avec un motif : la correction reste dans l'historique.`,disponible:e=>`${e} ★`,disponibleLong:e=>`${e} étoile${e>1?`s`:``} à dépenser`,reserve:e=>`${e} de côté`,semaine:e=>`${e} cette semaine`,corriger:`Corriger`,corrigerNom:e=>`Corriger les étoiles ${it(e)}`,historique:`Historique`,historiqueNom:e=>`Historique des étoiles ${it(e)}`,masquer:`Masquer`,montant:`Correction`,moins:`Retirer une étoile`,plus:`Ajouter une étoile`,motif:`Motif (facultatif)`,motifExemple:`anniversaire`,apercu:(e,t)=>`${e} → ${t}`,negatif:e=>`Au plus −${e} : le solde ne descend pas sous zéro.`,nul:`Choisissez un nombre d'étoiles à ajouter ou à retirer.`,enregistrer:`Enregistrer`,annuler:`Annuler`,chargement:`Lecture de l'historique…`,aucun:`Aucun mouvement.`,erreurJournal:`Impossible de lire l'historique.`,archives:e=>`Enfants archivés (${e})`,par:e=>`par ${e}`,parAutomatisation:`par une automatisation`,lignes:{gain:e=>`+1 · ${e}`,retrait:(e,t,n)=>`${e===0?`0`:`−${Math.abs(e)}`} · ${t}${n?` · ${n}`:``}`,tirelireVide:` (tirelire vide)`,reservation:(e,t)=>`−${e} réservée${e>1?`s`:``} · ${t}`,debit:(e,t)=>`${e} prise${e>1?`s`:``} · ${t} (envie acceptée)`,remboursement:(e,t)=>`+${e} rendue${e>1?`s`:``} · ${t}`,correction:(e,t)=>`Correction ${e>0?`+`:`−`}${Math.abs(e)}${t?` · ${t}`:``}`},raisons:{sortie_fait:`ressortie de Fait`,nature:`plus un coup de main`,assignes:`réassignée`,autre:`retirée`}},notifications:{titre:`Notifications aux parents`,companion:`sur l'app Companion`,famille:`Pour toute la famille`,parents:`Pour chaque parent`,types:{assignation:{libelle:`Un ticket confié à un parent`,aide:`Ou un ticket de son groupe, s'il n'est encore à personne.`,court:`Confié`},fait_enfant:{libelle:`Un enfant a fini une tâche`,aide:`Les parents sont prévenus, sauf celui qui l'a passée en Fait.`,court:`Fini`},idee:{libelle:`Une idée attend d'être validée`,aide:`Le lien ouvre l'idée : la valider ou l'écarter.`,court:`Idée`},relance:{libelle:`Relance d'un ticket en attente`,aide:`Le jour de sa date de relance, à 8 h.`,court:`Relance`},verification:{libelle:`Un coup de main attend ma vérification`,aide:`Valider ou « Pas encore » depuis la notification.`,court:`À vérifier`}},telephones:e=>`${e} téléphone${e>1?`s`:``}`,sansLien:`sans lien vers le ticket`,aucunTelephone:`Aucun téléphone trouvé : renseignez sa personne (person.*) dans sa fiche, ou liez son compte, puis installez l'app Companion.`,chargement:`Recherche des téléphones…`,erreurLecture:`Impossible de lire les téléphones des parents.`,coupeFamille:`coupé pour toute la famille`,choixDe:e=>`Notifications de ${e}`,caseDe:(e,t)=>`${e} : ${t}`,tester:`Envoyer un test`,testerDe:e=>`Envoyer un test à ${e}`,envoi:`Envoi…`,testEnvoye:e=>`Test envoyé à ${e} téléphone${e>1?`s`:``}.`,testErreur:e=>`Échec de l'envoi : ${e}.`,aucunParent:`Aucun parent actif.`},verification:{titre:`Coups de main à vérifier`,nouveau:`nouveau`,aide:`Pour les enfants cochés, un parent vérifie la tâche avant que l'étoile arrive. Désactivé par défaut.`,effetOui:`Un parent vérifie d'abord`,effetNon:`L'étoile arrive tout de suite`,enAttente:e=>`${e} en attente`,enAttenteLong:e=>`${e} tâche${e>1?`s`:``} en attente de vérification`,garde:(e,t)=>`${e} a ${t} tâche${t>1?`s`:``} en attente : ${t>1?`elles restent`:`elle reste`} à vérifier. Les prochaines rapporteront l'étoile tout de suite.`,regle:`Les tâches déjà en attente restent à vérifier, même si on décoche l'enfant. Un parent qui passe lui-même la tâche dans Fait donne l'étoile tout de suite.`,enClair:`En clair`,clairOui:e=>`${C(e)} : l'étoile arrive quand un parent a vérifié la tâche.`,clairNon:e=>`${C(e)} : l'étoile arrive dès que la tâche est finie.`,clairOu:`À vérifier sur le téléphone : la notification (Valider ou Pas encore) ou la liste « À vérifier » du panneau. « Pas encore » renvoie la carte dans À faire, sans étoile, avec un mot facultatif.`,aucunEnfant:`Aucun enfant actif.`},envies:{titre:`Envies proposées par les parents`,nombre:e=>`${e} envie${e>1?`s`:``}`,vide:`liste vide`,aide:`Les enfants les voient d'abord, de la moins chère à la plus chère, avant d'écrire la leur. Liste vide : ils écrivent directement leur envie. À la mise à jour, la liste reprend les quatre envies d'avant, au même prix.`,liste:`Liste des envies proposées`,glisser:`Glisser pour réordonner`,poignee:e=>`Glisser pour réordonner « ${e} »`,position:(e,t,n)=>`« ${e} » : ${t} sur ${n}`,modifier:e=>`Modifier « ${e} »`,retirer:e=>`Retirer « ${e} »`,retirerCourt:`Retirer`,prix:e=>`Prix : ${e} étoile${e>1?`s`:``}`,moinsCher:e=>`« ${e} » moins chère`,plusCher:e=>`« ${e} » plus chère`,tous:`Tous les enfants`,certains:`Certains`,seulement:e=>`${C(e)} seulement`,uneSeuleFois:`Une seule fois`,uneSeuleFoisCourt:`une seule fois`,uneSeuleFoisAide:`Elle sort de la liste une fois accordée. Sinon, elle reste.`,listeVide:e=>`Aucune envie proposée. Les enfants écrivent directement la leur, à ${e} étoile${e>1?`s`:``}.`,resume:e=>{let t=e=>`${e} étoile${e>1?`s`:``}`,n=e=>e.min===e.max?`(${t(e.min)})`:`(de ${e.min} à ${t(e.max)})`,r=e.filter(e=>e.nombre>0),i=e.filter(e=>e.nombre===0),a=[];if(r.length){let e=r.map((e,t)=>t===0?`${e.prenom} voit ${e.nombre} envie${e.nombre>1?`s`:``} ${n(e)}`:`${e.prenom} ${e.nombre} ${n(e)}`);a.push(`${e.join(`, `)}.`)}if(i.length){let e=C(i.map(e=>e.prenom));a.push(i.length>1?`${e} n'en voient aucune.`:`${e} n'en voit aucune.`)}return a.push(`Une envie demandée garde son titre et son prix, même si vous les changez ensuite.`),a.join(` `)},retiree:e=>`« ${e} » retirée de la liste.`,annuler:`Annuler`,ajouter:`Ajouter une envie`,nouvelle:`Nouvelle envie`,idees:`Des idées en un toucher`,ideesPrefixe:`Idées :`,dejaLa:e=>e>1?`(${e} autres idées sont déjà dans la liste)`:`(une autre idée est déjà dans la liste)`,pictoLibelle:`Picto`,picto:e=>`Picto ${e} : toucher pour changer`,champTitre:`Titre (ce que voit l'enfant)`,champTitreCourt:`Titre de l'envie`,exemple:`Par ex. : Pizza maison le samedi`,champPrix:`Prix (1 à 50)`,champPrixCourt:`Prix`,pourQui:`Pour qui`,boutonAjouter:e=>`Ajouter l'envie · ${e} étoile${e>1?`s`:``}`,enregistrer:`Enregistrer`,fermer:`Annuler`,auMoinsUn:`Choisissez au moins un enfant`,titreObligatoire:`Donnez un titre à l'envie.`,envoi:`Envoi…`,ajoutee:(e,t)=>`« ${e} » ajoutée, à ${t} étoile${t>1?`s`:``}.`,enregistree:e=>`« ${e} » enregistrée. Une demande déjà faite garde son ancien prix.`},limiteEnvies:{titre:`Envies par jour et par enfant`,aide:`Compte chaque envie demandée aujourd'hui, choisie ou écrite. Une envie refusée ne compte plus. Les idées restent gratuites et sans limite.`,aucune:`Pas de limite`,parJour:e=>`${e} par jour`,parEnfant:`Pour chaque enfant`,commeFamille:e=>`Comme la famille (${e===`aucune`?`pas de limite`:`${e} par jour`})`,pour:e=>`Envies par jour pour ${e}`,enClair:`En clair`,clair:(e,t)=>`${e} : ${t===`aucune`?`pas de limite`:`${t} envie${t>1?`s`:``} par jour`}`,bloquer:`Pour bloquer toutes les envies, fermez la boîte à idées ou mettez les étoiles en pause.`},assistants:{titre:`Assistants IA`,intro:`Demander à Claude, à Gemini ou à Assist de lister vos tâches, de les faire avancer ou d'en créer. Chaque geste passe par Home Assistant, avec les droits de votre compte.`,autoriser:`Autoriser les assistants`,nouveau:`nouveau`,aideAutoriser:`Éteint par défaut. Éteint, aucun assistant ne voit le Kanban : ses gestes disparaissent de Home Assistant.`,eteintExplication:`Allumez-le pour choisir ce que les assistants peuvent faire, qui peut s'en servir, et voir l'adresse à leur donner.`,peuvent:`Ce qu'ils peuvent faire`,lire:`Lire seulement`,lireTexte:`Lister, chercher, résumer : mes tâches, celles d'un membre ou d'un projet, en retard, du jour.`,agir:`Lire et agir`,agirTexte:`En plus : créer, déplacer, terminer, prendre, réassigner, changer l'échéance, ajouter une note, archiver. L'assistant demande votre accord avant chaque changement.`,jamais:`Jamais par un assistant : supprimer, vider les archives, gérer les membres, les groupes, les projets, les réglages, les étoiles, les modèles et les tâches récurrentes. Ces gestes restent dans le panneau.`,qui:`Qui peut s'en servir`,quiAide:`Chacun parle à l'assistant avec son propre compte Home Assistant, et agit avec ses droits. Un compte non coché reçoit « Les assistants ne sont pas autorisés pour votre compte ».`,effetAgir:`Parent : lit et agit, comme dans le panneau`,effetLire:`Parent : lit seulement`,effetNon:`Pas d'assistant pour ce compte`,nonConcerne:`Pas de compte Home Assistant : non concernée`,adminSansMembre:e=>`${e} (administrateur, sans membre)`,aucunCandidat:`Aucun compte de parent n'est lié à un compte Home Assistant.`,recoit:`Ce que l'assistant reçoit`,recoitAide:`L'assistant envoie ce qu'il lit au service d'IA que vous avez choisi (Anthropic, Google…). Le Kanban n'en envoie que le nécessaire.`,etoiles:`Étoiles et envies des enfants`,etoilesOui:`Allumé : les tirelires et les envies en attente sont lisibles par l'assistant.`,etoilesNon:`Éteint par défaut : ni les tirelires ni les envies ne quittent la maison. Les autres tâches des enfants restent lisibles.`,envoye:`Envoyé`,envoyeTexte:`Les tâches que votre compte voit : titre, projet, colonne, prénoms des assignés, échéance, motif d'attente. Les noms des projets et des membres.`,jamaisEnvoye:`Jamais envoyé`,jamaisEnvoyeTexte:`Avatars, couleurs, comptes et identifiants Home Assistant, téléphones, réglages, journal des étoiles, tâches archivées de plus de 30 jours.`,brancher:`Brancher un assistant`,brancherAide:`Une fois pour toute la maison : ajoutez l'intégration « Model Context Protocol » de Home Assistant et cochez « Kanban familial ». Ensuite, chaque parent branche son assistant avec cette adresse.`,adresse:`Adresse du serveur MCP`,copier:`Copier`,copiee:`Copiée`,adresseLocale:`Adresse locale : elle ne marche qu'à la maison. Pour Claude ou Gemini, renseignez l'URL externe de Home Assistant (Paramètres › Système › Réseau).`,sansAdresse:`Home Assistant ne connaît pas son adresse : renseignez-la dans Paramètres › Système › Réseau.`,mcpOk:e=>`Serveur MCP de Home Assistant trouvé, API « Kanban familial » cochée : ${e} geste${e>1?`s`:``} proposé${e>1?`s`:``}`,mcpAbsent:`Serveur MCP de Home Assistant introuvable : ajoutez-le dans Paramètres › Système › IA.`,mcpNonServi:`Le serveur MCP ne sert pas le Kanban : cochez « Kanban familial » dans ses options.`,mcpTous:`Le serveur MCP sert tous les outils d'IA (« Expose all AI tools ») : il exige alors un compte administrateur. Pour un parent non administrateur, décochez-le et cochez « Kanban familial ».`,mcpLectureSeule:`Le serveur MCP est en lecture seule (« Read-only ») : les gestes d'écriture n'y sont pas proposés.`,mcpPlusieurs:`Plusieurs serveurs MCP sont configurés : gardez-en un seul.`,nonAdmin:e=>`${C(e)} n'${e.length>1?`ont`:`a`} pas de compte administrateur : le serveur MCP ${e.length>1?`les`:`le`} refusera tant que « Require an administrator account » est coché dans ses options.`,clients:`Guide pas à pas`,claude:`Claude`,claudeTexte:`Ordinateur, web et téléphone : un connecteur personnalisé.`,gemini:`Gemini CLI`,geminiTexte:`Sur un ordinateur, avec un jeton d'accès.`,assist:`Assist`,assistTexte:`À la voix ou au clavier, dans Home Assistant.`,reverifier:`Vérifier de nouveau`,guidePage:`assistants.md`,guideLien:e=>`Guide pas à pas : ${e}`,journal:`Derniers gestes via un assistant`,journalMention:`les 100 derniers`,journalVide:`Aucun geste pour l'instant.`,journalAide:`Les refus y figurent aussi. Les événements kanban_familial_ticket_* portent « via un assistant », pour vos automatisations.`,voir100:`Voir les 100`,voirMoins:`Voir les 10 derniers`,quiInconnu:`Sans compte`,refuse:e=>`refusé : ${e}`,gestes:{mes_taches:`a demandé ses tâches`,taches:`a lu des tâches`,chercher:`a cherché des tâches`,tache:`a lu une tâche`,famille:`a lu la famille et les projets`,envies:`a lu les envies`,creer:`a créé`,deplacer:`a déplacé`,prendre:`a pris`,assigner:`a assigné`,modifier:`a modifié`,noter:`a ajouté une note à`,archiver:`a archivé`},cite:e=>`« ${e} »`,tachesN:e=>`${e} tâche${e>1?`s`:``}`,motifs:{assistant_eteint:`assistants coupés`,assistant_compte_refuse:`compte non autorisé`,assistant_lecture_seule:`lecture seule`,unauthorized:`pas permis`,not_found:`introuvable`,version_conflict:`la tâche avait changé`,conflict:`impossible maintenant`,invalid_format:`demande incomplète`},motifAutre:`refusé`,via:{mcp_server:`MCP`,conversation:`Assist`},resumeEteint:`Éteint`,resume:(e,t)=>`${e?`Lire et agir`:`Lire seulement`} · ${t} compte${t>1?`s`:``}`,erreurLecture:`Impossible de lire l'état des assistants.`,reessayer:`Réessayer`}},modeles:{bouton:`Modèles`,feuille:{titre:`Ajouter depuis un modèle`,gerer:`Gérer`,consigne:`Un toucher crée tout de suite. « Choisir… » pour changer qui ou quand.`,fermer:`Fermer`,choisir:`Choisir…`,choisirAria:e=>`Choisir qui et quand pour ${e}`,vide:`Aucun modèle pour l'instant.`,creerUn:`Créer un modèle`,envoi:`Création…`},choisir:{pourChacun:`Pour chacun de`,ensemble:`Ensemble`,pourGroupe:e=>`Pour le groupe ${e}`,echeance:`Échéance`,retour:`Retour`,creerPour:e=>`Créer pour ${e}`,creerGroupe:e=>`Créer pour le groupe ${e}`,personne:`Choisissez au moins une personne`,segments:{aujourd_hui:`Aujourd'hui`,demain:`Demain`,aucune:`Aucune`,dans_n_jours:e=>`Dans ${e} j`}},annuler:`Annuler`,depuisModele:`depuis un modèle`,enregistre:e=>`Modèle « ${e} » enregistré.`,echeances:{aucune:`sans échéance`,aujourdhui:`aujourd'hui`,demain:`demain`,dansJours:e=>e>1?`dans ${e} jours`:`dans 1 jour`},archive:e=>`${e} (archivé)`,personne:`personne pour l'instant`,messages:{application:at,annulation:(e,t)=>e?t?t===1?`Annulé, sauf 1 ticket déjà modifié.`:`Annulé, sauf ${t} tickets déjà modifiés.`:`Annulé.`:`Rien à annuler : les tickets ont déjà été modifiés.`},court:{chacun:e=>`Un pour chacun : ${e}`,ensemble:e=>`Tous ensemble : ${e}`,groupe:e=>`Groupe ${e}, le premier qui le prend`},clair:{chacun:e=>`Un ticket pour chacun : ${e}`,ensemble:e=>`Un seul ticket, pour ${e} ensemble`,groupe:e=>`Un ticket pour le groupe ${e}, pris par le premier qui dit « C'est moi »`,coupDeMain:`coup de main (une étoile pour chaque enfant)`,obligatoire:`à faire quand même, sans étoile`,pasDeSecond:`Une personne qui a encore le sien n'en reçoit pas un second.`},avertissements:{projet:e=>`Le projet ${e} est archivé : ce modèle ne peut pas servir.`,groupe:e=>`Le groupe ${e} est archivé : ce modèle ne peut pas servir.`,membre:e=>`${e} est archivé : il sera ignoré.`,aucunMembre:`Aucun membre actif : ce modèle ne peut pas servir.`},inutilisable:{projet:e=>`Projet ${e} archivé`,groupe:e=>`Groupe ${e} archivé`,membres:`Aucun membre actif`},parametres:{ligne:`Modèles de tâches`,ligneNombre:e=>e>1?`${e} modèles`:e===1?`1 modèle`:`aucun modèle`,fil:`Paramètres`,titre:`Modèles de tâches`,intro:`Des tickets préremplis qu'un parent ajoute en un toucher, depuis le bouton « Modèles » ou un bouton de tableau de bord. Ils ne créent rien tout seuls.`,liste:`Liste des modèles`,nouveau:`+ Nouveau modèle`,deplacer:e=>`Déplacer ${e}`,position:(e,t,n)=>`${e} : ${t} sur ${n}`,archives:e=>`Modèles archivés (${e})`,aucun:`Aucun modèle pour l'instant : « + Nouveau modèle » en crée un.`},fiche:{modifier:e=>`Modifier « ${e} »`,nouveau:`Nouveau modèle`,fermer:`Fermer`,picto:`Picto`,titre:`Titre du ticket (et nom du bouton)`,nomDifferent:e=>`Nom actuel du bouton : « ${e} » (il prendra le titre)`,pourQui:`Pour qui`,pour:{chacun:{libelle:`Chacun`,aide:`un ticket par personne`},ensemble:{libelle:`Ensemble`,aide:`un ticket pour tous`},groupe:{libelle:`Un groupe`,aide:`le premier qui le prend`}},membres:`Membres`,groupe:`Groupe`,echeance:`Échéance`,echeances:{aujourd_hui:`Aujourd'hui`,demain:`Demain`,dans_n_jours:`Dans N jours`,aucune:`Aucune`},jours:`Nombre de jours`,heure:`Heure (facultative)`,projet:`Projet`,priorite:`Priorité`,priorites:{normale:`Normale`,haute:`Haute`,basse:`Basse`},nature:`Nature`,natures:{obligatoire:`À faire quand même`,coup_de_main:`Coup de main ★`},description:`Description (markdown)`,etiquettes:`Étiquettes :`,retirerEtiquette:e=>`Retirer l'étiquette ${e}`,enClair:`En clair`,dansHA:`Dans Home Assistant`,boutonHA:(e,t)=>[`Le bouton `,e,` le déclenche : un bouton de tableau de bord, une étiquette NFC ou une automatisation, ou « ${t} » à Assist, si vous lui exposez le bouton.`],boutonApres:`Le bouton apparaîtra dans Home Assistant après l'enregistrement.`,boutonArchive:`Pas de bouton tant que le modèle est archivé.`,enregistrer:`Enregistrer`,envoi:`Envoi…`,archiver:`Archiver`,desarchiver:`Désarchiver`,supprimer:`Supprimer`,confirmerSupprimer:e=>`Supprimer « ${e} » ? Les tickets déjà créés restent.`,boutonSupprimer:`Supprimer`,note:`Modifier le modèle ne change pas les tickets déjà créés. Le supprimer non plus.`,titreObligatoire:`Donnez un titre au ticket.`,membresObligatoires:`Choisissez au moins un membre.`,groupeObligatoire:`Choisissez le groupe.`,conflit:`Ce modèle a changé entre-temps`,recharger:`Recharger`,quitter:`Des modifications ne sont pas enregistrées. Les abandonner ?`,abandonner:`Abandonner`,enregistreOk:`Modèle enregistré.`}},verification:{bouton:`À vérifier`,boutonNombre:e=>`À vérifier (${e})`,titre:`À vérifier`,nombre:e=>`${e} tâche${e>1?`s`:``} à vérifier`,retour:`Retour`,intro:e=>`Des coups de main finis par ${C(e)}. Chaque étoile arrive quand vous validez.`,vide:`Rien à vérifier pour l'instant.`,quitterModeEnfants:`Quittez le mode enfants pour vérifier.`,note:`Une tâche que vous passez vous-même dans Fait donne l'étoile tout de suite.`,qui:(e,t)=>t?`${C(e)} · ${t}`:C(e),valider:`Valider`,pasEncore:`Pas encore`,motPour:e=>`Un mot pour ${C(e)} (facultatif)`,motExemple:`Par ex. : il manque les verres`,aideRefus:`La carte revient dans « À faire », sans étoile. Votre mot s'affiche dessus, avec votre avatar.`,aideMixte:e=>`${C(e)} ${e.length>1?`perdent`:`perd`} aussi l'étoile déjà gagnée sur cette tâche.`,retourFormulaire:`Retour`,renvoyer:`Renvoyer à faire`,envoi:`Envoi…`,valide:(e,t)=>`+1 étoile pour ${C(e)} · « ${t} »`,valideSansGain:e=>`« ${e} » est validé.`,refuse:(e,t)=>`« ${e} » revient dans À faire pour ${C(t)}.`,aLInstant:`à l'instant`,ilYA:e=>`il y a ${e} min`,marque:`À vérifier : l'étoile attend un parent`,marqueCourte:`à vérifier`,aRefaire:`à refaire`,motDe:(e,t)=>`Mot de ${e} : ${t}`,motParent:e=>`Mot d'un parent : ${e}`,fiche:{titre:`Coup de main à vérifier`,texte:e=>`${C(e)} ${e.length>1?`ont`:`a`} fini ce coup de main. L'étoile arrive quand vous validez.`,refuse:e=>e?`« Pas encore », a dit ${e}.`:`« Pas encore », a dit un parent.`}},lien:{absent:`Ce ticket n'est plus sur le tableau.`},recurrence:{ticketRecurrent:`Ticket récurrent`,frequences:{une_fois:`Une fois`,jour:`Chaque jour`,semaine:`Chaque semaine`,mois:`Chaque mois`},desactiveIdee:`Une idée se répète une fois validée.`,desactiveFait:`Ce ticket est fait.`,desactiveColonneFait:`Une carte mise dans « Fait » ne se répète pas : choisissez une autre colonne.`,desactiveColonneIdee:`Une idée se répète une fois validée : choisissez une autre colonne.`,elleRevient:`Elle revient`,bases:{dates_fixes:`À dates fixes`,apres_fin:`Après avoir été finie`},basesAide:{dates_fixes:`Les poubelles, le lundi et le jeudi`,apres_fin:`Changer les draps, 2 semaines après`},apparition:`Quand la carte apparaît-elle ?`,apparitions:{le_jour_meme:`Le jour prévu, pas avant`,des_que_faite:`Dès que la précédente est faite`},apparitionsAide:{le_jour_meme:`Personne ne peut la faire en avance.`,des_que_faite:`Elle attend au tableau jusqu'à son jour.`},changementModeAide:e=>`La prochaine carte (${e}) sera créée tout de suite.`,premiereApparaitra:e=>`La première carte apparaîtra le ${e}${e.endsWith(`.`)?``:`.`}`,apparaitCeJourLa:`(apparaît ce jour-là)`,resumeApparition:{le_jour_meme:` ; la carte apparaît le jour même`,des_que_faite:` ; la suivante apparaît dès que la précédente est faite`},aPartirDe:`À partir de`,aPartirDeAide:`Vide : dès minuit`,viderHeure:`Vider`,viderHeureAria:`Vider l'heure d'apparition`,resumeApparitionA:e=>` ; la carte apparaît le jour même à ${e}`,premiereApparaitraAujourdhui:e=>`La première carte apparaîtra aujourd'hui à ${e}.`,siDepassee:`Si elle n'est pas faite à temps ?`,siDepasseeChoix:{garder:`Elle reste, en retard`,retirer:`Elle disparaît le lendemain`},siDepasseeAide:{garder:`La suivante attend qu'elle soit faite.`,retirer:`Elle est archivée, pas faite. La suivante arrive à son jour.`},resumeRetirer:` ; pas faite, elle disparaît le lendemain`,disparaitraTout:e=>`La carte en retard (${e}) disparaîtra tout de suite.`,ligneRetirer:`Si elle n'est pas faite à temps, elle disparaît le lendemain et la suivante prend sa place.`,intervalle:`Intervalle`,tousLes:e=>e===`semaine`?`Toutes les`:`Tous les`,unite:(e,t)=>e===`jour`?t>1?`jours`:`jour`:e===`semaine`?t>1?`semaines`:`semaine`:`mois`,moins:`Moins`,plus:`Plus`,jours:`Les jours`,joursCourts:[`L`,`M`,`M`,`J`,`V`,`S`,`D`],joursLongs:[`lundi`,`mardi`,`mercredi`,`jeudi`,`vendredi`,`samedi`,`dimanche`],jourDuMois:`Le jour du mois`,le:`le`,duMois:`du mois`,dernierJour:`dernier jour`,commenceLe:`Commence le`,aFaireAvant:`À faire avant`,aFaireAvantAide:`facultatif : l'heure de l'échéance de chaque carte`,qui:`Qui la fait à chaque fois`,modes:{tour_de_role:`À tour de rôle`,ensemble:`Tous ensemble`,premier:`Le premier qui la prend`},membres:`Les personnes`,groupe:`Le groupe`,ordre:`Ordre :`,avancer:e=>`Avancer ${e}`,reculer:e=>`Reculer ${e}`,sarrete:`S'arrête`,fins:{jamais:`Jamais`,le:`À une date`,apres:`Après un nombre de fois`},dateFin:`Date de fin`,nombreFois:`Nombre de fois`,fois:`fois`,resume:`Résumé et prochaines dates`,calcul:`Calcul…`,ligneDatesFixes:`Si elle n'est pas faite à temps, la carte reste en retard et ne se dédouble pas.`,exempleApresFin:e=>`Exemple : finie aujourd'hui, elle revient le ${e}${e.endsWith(`.`)?``:`.`}`,plusAucune:`Plus aucune carte : la fin est atteinte.`,recalculer:`Recalculer aussi la carte ouverte`,recalculerAide:`Sa date suit la nouvelle règle ; qui la fait aussi, si elle n'est pas commencée.`,recalculerProchaine:`Recalculer aussi la prochaine carte`,recalculerProchaineAide:`Elle n'est pas encore créée : sa date suit la nouvelle règle.`,mentionPartages:`Les changements du titre, du picto, du projet, de la nature et de la description valent aussi pour les prochaines cartes.`,colonneFixee:`Une tâche récurrente commence dans « À faire ».`,cetteCarte:`Cette carte`,cetteFois:`Cette fois`,tousLesJours:e=>e>1?`Tous les ${e} jours`:`Tous les jours`,toutesLesSemaines:ot,tousLesMois:st,leJourDuMois:ct,rythmeSemaine:(e,t)=>t.length?`${ot(e)} ${C(t.map(e=>`le ${e}`))}`:ot(e),rythmeMois:(e,t)=>`${st(e)} ${ct(t)}`,heureEnClair:(e,t)=>t?`${e} h ${String(t).padStart(2,`0`)}`:`${e} h`,apresFinie:(e,t)=>`${e} ${t===`jour`?e>1?`jours`:`jour`:t===`semaine`?e>1?`semaines`:`semaine`:`mois`} après avoir été finie`,avant:e=>`, avant ${e}`,resumeTour:e=>`, à tour de rôle : ${e}`,resumeEnsemble:e=>`, tous ensemble : ${e}`,resumePremier:e=>`, pour le premier du groupe ${e} qui la prend`,jusquau:e=>`, jusqu'au ${e}`,nFois:e=>`, ${e} fois`,erreurs:{jours:`Choisis au moins un jour.`,membres:`Choisis au moins une personne.`,groupe:`Choisis le groupe qui pourra la prendre.`,finDate:`Choisis la date de fin.`,finNombre:`De 1 à 999 fois.`,intervalle:`De 1 à 99.`,debut:`Choisis la date de début.`,heureApparition:`La carte apparaîtrait après son heure d'échéance : choisissez une heure plus tôt, ou videz le champ.`},historique:(e,t)=>e?`Créée par ${e} le ${t}`:`Créée le ${t}`,dejaFaite:e=>e===0?`Pas encore faite`:e===1?`Déjà faite 1 fois`:`Déjà faite ${e} fois`,pasFaite:e=>`Pas faite ${e} fois`,carteNumero:e=>`Carte n° ${e}`,carteNumeroCourt:e=>`carte n° ${e}`,prochaine:(e,t)=>t?`Prochaine : ${e}, ${t}`:`Prochaine : ${e}`,derniereFois:`Dernière fois`,arretee:`Répétition arrêtée`,termineeLe:e=>`Répétition terminée le ${e}`,terminee:`Répétition terminée`,creeeParLaRepetition:`Créée par la répétition`,arreter:`Arrêter la répétition`,reprendre:`Reprendre la répétition`,confirmerArreter:`Arrêter ? La carte ouverte reste ; les suivantes ne seront plus créées.`,boutonArreter:`Arrêter`,confirmerSupprimer:e=>`Supprimer cette carte ? La suivante sera créée : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,confirmerArchiver:e=>`Archiver cette carte ? La suivante sera créée : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,confirmerSupprimerJourMeme:e=>`Supprimer cette carte ? La suivante apparaîtra le jour prévu : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,confirmerArchiverJourMeme:e=>`Archiver cette carte ? La suivante apparaîtra le jour prévu : ${e}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,lesDeux:e=>e===2?`les deux`:`les ${e}`,premierQuiLaPrend:`le premier qui la prend`,titreParametres:`Tâches récurrentes`,aucune:`Aucune tâche récurrente. Choisissez « Chaque jour », « Chaque semaine » ou « Chaque mois » dans la fiche d'un ticket.`,etats:{active:`active`,arretee:`arrêtée`,terminee:e=>`terminée le ${e}`},arreterCourt:`Arrêter`,reprendreCourt:`Reprendre`,reprendreRegle:e=>`Reprendre « ${e} »`,repriseAide:`Sa fin est atteinte : choisissez une nouvelle fin pour la reprendre.`,repriseConflitVersion:`Cette répétition a changé entre-temps. Vérifiez la fin, puis réessayez.`,annuler:`Annuler`,supprimer:`Supprimer`,confirmerSupprimerRegle:`Supprimer la règle ? Les cartes déjà créées restent, sans la répétition.`,boutonSupprimerRegle:`Supprimer la règle`,ouvrirCarte:`Ouvrir la carte`,ouvrirCarteDe:e=>`Ouvrir la carte « ${e} »`,ouvrirDerniereCarte:`Ouvrir la dernière carte`,ouvrirDerniereCarteDe:e=>`Ouvrir la dernière carte « ${e} »`,modifierRegle:`Modifier la règle`,modifierRegleDe:e=>`Modifier la règle « ${e} »`,titreRegle:`Règle de la tâche`,aideRegle:`Ces réglages valent pour les prochaines cartes de la tâche.`,regleDisparue:`Cette règle n'existe plus.`,regleModifieeAilleurs:`Cette règle vient d'être modifiée sur un autre écran.`},enfants:{titre:`Le tableau des enfants`,mode:`Mode enfants`,maintenir:`Maintenir 2 secondes pour éteindre`,colonnes:{idee:`Mes idées`,a_faire:`À faire`,en_cours:`Je m'y mets`,en_attente:`En pause`,fait:`Bravo, fini !`},deplierPause:e=>`En pause : ${e} tâche${e>1?`s`:``}. Afficher la colonne`,replierPause:`Replier la colonne « En pause »`,retourAuto:`Revenir à l'automatique`,retourAutoAide:`Le mode enfants s'allume tout seul sur la tablette et sur la vue des enfants.`,actions:{commencer:`Je m'y mets`,finir:`Fini !`,reprendre:`Je reprends`,pasMoi:`Pas moi`,pasMoiLong:`Pas moi : rendre la tâche au groupe`,bloquee:`Finis d'abord une tâche`},prendre:{titre:`Qui veut s'en occuper ?`,aide:`Touche ta tête pour prendre la tâche.`,vide:`Tout est pris, bravo !`,cestMoi:`C'est moi :`,sOccupe:e=>`${e} s'en occupe`,confier:e=>`Confier à ${e}`},quiEsTuAide:(e,t=2)=>`C'est ${e}. On revient à « personne » après ${t} minute${t>1?`s`:``} sans toucher.`,jauge:(e,t)=>`${e} tâche${e>1?`s`:``} en cours sur ${t}`,jaugeCourte:(e,t)=>`${e}/${t}`,reperes:{etoile:`Coup de main : rapporte une étoile`,plusUneEtoile:`+1 étoile`,epingle:`à faire quand même`,recurrente:`Tâche qui revient`,demandee:`Demandée : papa ou maman va dire oui`,prixEnvie:e=>`${e} ★`,prixEnvieLong:e=>`Envie : ${e} étoile${e>1?`s`:``}`,avec:e=>`avec ${e}`,enRetard:`en retard`,ceSoir:`ce soir`},limiteDouce:`Termine d'abord une tâche`,felicitation:{etoile:`Bravo ! +1 étoile`,sansEtoile:`Bravo, c'est fait !`,attente:`Bravo ! Papa ou maman va vérifier`},verification:{papaMaman:`Papa ou maman va vérifier`,etoileAttente:`Étoile en attente : un parent va vérifier`,enAttente:e=>`${e} étoile${e>1?`s`:``} en attente : papa ou maman va vérifier`,aRefaire:`à refaire`,motDe:(e,t)=>`Mot de ${e} : ${t}`,motParent:e=>`Mot d'un parent : ${e}`},etoiles:{pastille:e=>`${e} étoile${e>1?`s`:``} : voir mes étoiles`,tirelire:e=>`La tirelire ${it(e)}`,tirelireRegion:`Tirelire d'étoiles`,etoiles:`étoiles`,semaine:e=>`cette semaine : ${e}`,misesDeCote:e=>`${e} mise${e>1?`s`:``} de côté`,proposer:`Proposer une envie`,proposerLabel:(e,t)=>`Proposer une envie : ${e} étoile${e>1?`s`:``}${t?`, il en manque ${t}`:``}`,gratuit:`Une idée, c'est gratuit`,enPause:`Les étoiles sont en pause.`},idee:{titre:`J'ai une idée`,titreEnvie:`Une autre envie`,fermer:`Fermer`,retour:`Retour`,etape:(e,t)=>`Étape ${e} sur 3 : ${t}`,etapes:[`pour quoi`,`la raconter`,`c'est parti`],pourQuoi:`C'est une idée pour…`,pourQuoiEnvie:`C'est une envie de…`,raconter:`Tu veux la raconter ?`,ecrire:`Ou écris-la (un grand peut aider)`,pasOblige:`Pas obligé : le picto suffit, un parent complète.`,envoyer:`J'envoie`,envoi:`Envoi…`,partie:`Ton idée est partie !`,partieEnvie:`Ton envie est partie !`,regarder:`Papa ou maman va la regarder.`,uneAutre:`Une autre idée`,retourTableau:`Retour au tableau`,retourEtoiles:`Retour à mes étoiles`,prix:e=>`Elle coûte ${e} étoile${e>1?`s`:``}`,manque:e=>`Il manque ${e} étoile${e>1?`s`:``}`,fermee:`La boîte à idées est fermée.`},mesEtoiles:{titre:`Mes étoiles`,titreDe:e=>`Les étoiles ${it(e)}`,retour:`Retour`,choisir:`Les étoiles de quel enfant ?`,grille:(e,t)=>`${e} étoile${e>1?`s`:``} à dépenser${t?`, ${t} mise${t>1?`s`:``} de côté`:``}`,semaine:e=>`Cette semaine : +${e}`,reserve:e=>`${e} étoile${e>1?`s`:``} mise${e>1?`s`:``} de côté pour ta demande`,commentGagner:`Comment j'en gagne`,regleCoup:`Un coup de main fini = 1 étoile`,regleOblig:`Devoirs, instrument : à faire quand même, sans étoile`,proposer:`Proposer une envie`,choisirEnvie:`Choisir une envie`,choisirEnvieLabel:(e,t)=>`Choisir une envie : dès ${e} étoile${e>1?`s`:``}${t?`, il en manque ${t}`:``}`,parentSansBouton:`Seul un enfant propose une envie, depuis son écran ou la tablette.`,insuffisantes:e=>`Il manque ${e} étoile${e>1?`s`:``}.`},aValider:{bouton:`À valider`,boutonNombre:e=>`À valider (${e})`,titre:`Idées à valider`,retour:`Retour`,vide:`Rien à valider.`,ideeDe:e=>/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Idée d'${e}`:`Idée de ${e}`,envieDe:(e,t)=>`${/^[aeiouyàâäéèêëîïôöùûü]/i.test(e)?`Envie d'${e}`:`Envie de ${e}`} · ${t} étoile${t>1?`s`:``}`,parAutomatisation:`Idée d'une automatisation`,ideeProposee:`Idée proposée`,valider:`Valider`,ecarter:`Écarter`,ouvrir:`Ouvrir`,nature:`Nature à la validation`,natureEtoile:`Coup de main ★`,natureEpingle:`À faire quand même`,oui:`Oui`,pasMaintenant:`Pas maintenant`,ouiAide:(e,t)=>`${e} étoile${e>1?`s`:``} ser${e>1?`ont`:`a`} prise${e>1?`s`:``} dans la tirelire ${it(t)}`,nonAide:(e,t)=>`Les ${e} étoile${e>1?`s`:``} revien${e>1?`nent`:`t`} à ${t}`,confirmerEcart:(e,t,n)=>n?`Écarter cette envie ? ${e>1?`Les ${e} étoiles reviendront`:`L'étoile reviendra`} à ${t}.`:`Écarter cette envie ?`,ouiEcarter:`Oui, écarter`},envies:{titre:`Choisis une envie`,retour:`Retour`,tirelire:`Ma tirelire`,region:`Les envies proposées par papa et maman`,tuile:(e,t,n,r)=>`${e}, ${t} étoile${t>1?`s`:``}${n?`, demandée`:r>0?`, il en manque ${r}`:``}`,demandee:`Demandée`,encore:e=>`encore ${e}`,autre:`J'ai une autre envie`,autreAide:e=>`Une envie écrite coûte ${e} étoile${e>1?`s`:``}`,confirmer:`Je la demande !`,envoi:`Envoi…`,coute:(e,t)=>`Coûte ${e} étoile${e>1?`s`:``}${t>0?`, il en manque ${t}`:``}`,demande:`Demandé !`,direOui:`Papa ou maman va dire oui.`,misesDeCote:e=>`${e} étoile${e>1?`s`:``} mise${e>1?`s`:``} de côté`,retourListe:`Retour à mes envies`,aucune:`Aucune envie proposée pour l'instant.`},limite:{jetons:(e,t)=>e>0?`Encore ${e} envie${e>1?`s`:``} aujourd'hui, sur ${t}`:`Plus d'envie aujourd'hui`,fini:`C'est tout pour aujourd'hui, reviens demain !`,finiCourt:`c'est tout pour aujourd'hui`,tuile:(e,t)=>`${e}, ${t} étoile${t>1?`s`:``}, c'est tout pour aujourd'hui`,proposer:`Proposer une envie : c'est tout pour aujourd'hui`,choisir:`Choisir une envie : c'est tout pour aujourd'hui`}},enviesParents:{titre:`Envies`,bouton:`Envies`,mesTaches:`Mes tâches`,intro:`Ce que les enfants peuvent s'offrir avec leurs étoiles.`,aRepondre:`À répondre`,aRepondreAria:e=>e?`${e} envie${e>1?`s`:``} à répondre`:`aucune envie à répondre`,rien:`Rien à répondre pour l'instant.`,proposees:`Envies proposées`,gerer:`Gérer`,triees:`Triées par prix, comme sur la tablette.`,prixCourt:e=>`${e} ★`,fermer:`Fermer`,ajouterPour:(e,t)=>`Ajouter · ${e} étoile${e>1?`s`:``}, ${t?`pour ${C(t)}`:`pour tous`}`,ajouteeVue:(e,t,n)=>`« ${e} » ajoutée, à ${t} étoile${t>1?`s`:``}.${n.length?` ${C(n)} ${n.length>1?`la voient`:`la voit`}.`:``}`},carteMurale:{titre:`Kanban`,ouvrirKanban:`Ouvrir le Kanban`,modifierDansKanban:`Modifier dans le Kanban`,apercuLectureSeule:`Aperçu : lecture seule`,referencesIntrouvables:`Un projet, une personne ou un groupe de cette carte n'existe plus : vérifiez sa configuration.`},editeurCarte:{titre:`Carte Kanban familial`,rubriques:{affichage:`Affichage`,vue:`Vue de départ`,filtres:`Filtres`,colonnes:`Colonnes`,modeEnfants:`Mode enfants`,tablette:`Tablette`},titreCarte:`Titre`,titreAide:`Laisser vide pour une carte sans titre.`,taille:`Taille`,tailles:{confortable:`Confortable`,compacte:`Compacte`},vues:{depart:`Comme le panneau`,globale:`Globale`,projet:`Par projet`,personne:`Par personne ou groupe`},departAide:`« Mes tâches », ou le groupe Enfants sur l'écran partagé.`,vueEnregistree:`Partir d'une vue enregistrée`,choisirVue:`Choisir une vue…`,aucuneVue:`Aucune vue enregistrée sur ce compte.`,copiee:e=>`Copiée de la vue « ${e} ». Changer cette vue ensuite ne change pas la carte.`,projets:`Projets`,projetsAide:`Aucun projet coché : tous les projets.`,personnes:`Personnes`,personnesAide:`Pour la vue par personne ; le groupe, s'il est choisi, prime.`,groupe:`Groupe`,aucunGroupe:`Aucun`,regroupement:`Regroupement`,regroupements:{aucun:`Aucun`,projet:`Par projet`,personne:`Par personne`},auMoinsUne:`Au moins une colonne.`,modes:{auto:`Automatique`,oui:`Oui`,non:`Non`},modeAide:`Automatique : allumé sur l'écran partagé et pour la vue des enfants.`,disposition:`Disposition`,dispositions:{un_enfant:`Un enfant à la fois`,couloirs:`Tous les enfants`},dispositionAide:`Quand un enfant agit. Un parent voit toujours tous les enfants.`,retour:`Retour automatique (minutes)`,retourAide:`Sans qu'on touche la carte pendant ce délai, elle revient à sa vue de départ et, sur l'écran partagé, à « Qui es-tu ? ».`,retourInvalide:`Un nombre entier de minutes, de 1 à 30.`,introuvable:`(introuvable)`,cleInconnue:e=>`Clé inconnue ignorée : ${e}`,chargement:`Lecture des projets et des personnes…`,injoignable:`Le Kanban n'est pas joignable : les listes de projets et de personnes ne peuvent pas être lues. Le reste se règle ici, ou en YAML.`},unEnfant:{mesTaches:`Mes tâches`,vide:`Rien à faire pour l'instant. Regarde ce qui est à prendre !`,fini:`Fini :`,ideesAttendent:e=>e>1?`${e} idées attendent le oui`:`${e} idée attend le oui`,cestMoi:`C'est moi !`,aide:`Sans toucher l'écran un moment, la tablette revient à « Qui es-tu ? ».`,etats:{en_cours:`Je m'y mets`,a_faire:`À faire`,en_attente:`En pause`}},temps:{aujourdhui:`aujourd'hui`,demain:`demain`,hier:`hier`,aHeure:(e,t)=>`${e} à ${t}`},grammaire:{enumerer:C},markdown:{coche:`fait`,nonCoche:`à faire`},langues:{noms:{fr:`français`,en:`anglais`}},donnees:{pictos:{jouets:`Jouets`,dents:`Dents`,lit:`Lit`,table:`Table`,linge:`Linge`,animal:`Animal`,chien:`Chien`,devoirs:`Devoirs`,cartable:`Cartable`,instrument:`Instrument`,courses:`Courses`,menage:`Ménage`,vaisselle:`Vaisselle`,poubelles:`Poubelles`,douche:`Douche`,bain:`Bain`,habits:`Habits`,plantes:`Plantes`,cuisine:`Cuisine`,voiture:`Voiture`,sport:`Sport`,dessin:`Dessin`,bricolage:`Bricolage`,appel:`Appel`,cadeau:`Cadeau`,vacances:`Vacances`,medicament:`Médicament`,dentiste:`Dentiste`},avatars:{renard:`Renard`,ours:`Ours`,chat:`Chat`,lapin:`Lapin`,panda:`Panda`,grenouille:`Grenouille`,poussin:`Poussin`,koala:`Koala`,chien:`Chien`,souris:`Souris`,pingouin:`Pingouin`,hibou:`Hibou`},envies:{histoire:`Une histoire en plus ce soir`,dessert:`Choisir le dessert`,film:`Choisir le film du vendredi`,parc:`Sortie au parc avec papa ou maman`,gouter:`Choisir le goûter`,jeu_video:`Un quart d'heure de jeu vidéo`,pizza:`Pizza maison le samedi`,copine:`Inviter une copine à la maison`},idees:{jouer:`Jouer`,sortir:`Sortir`,manger:`Manger`,film:`Un film`,dessiner:`Dessiner`,animal:`Un animal`,maison:`La maison`,autre:`Autre chose`},icones:{broom:`balai ménage nettoyer`,vacuum:`aspirateur ménage`,"spray-bottle":`produit ménage nettoyer vitres`,"washing-machine":`machine à laver lessive linge`,"tumble-dryer":`sèche-linge linge`,hanger:`cintre habits ranger`,"tshirt-crew":`tee-shirt habits vêtements`,"shoe-sneaker":`chaussures baskets`,iron:`repassage fer linge`,dishwasher:`lave-vaisselle vaisselle`,"silverware-fork-knife":`couverts table repas`,"silverware-clean":`vaisselle propre`,"pot-steam":`cuisine casserole repas`,"chef-hat":`cuisine cuisiner`,"food-apple":`pomme fruit goûter`,food:`repas manger`,"bread-slice":`pain boulangerie petit-déjeuner`,cup:`tasse boire`,coffee:`café`,fridge:`frigo réfrigérateur courses`,cart:`courses chariot magasin`,basket:`panier courses`,shopping:`achats sac courses`,store:`magasin commerce`,"trash-can":`poubelle déchets`,recycle:`recyclage tri poubelle jaune`,"delete-empty":`vider poubelle`,bed:`lit chambre dormir`,"bed-king":`grand lit chambre`,sleep:`dormir sieste`,toothbrush:`brosse à dents dents`,"toothbrush-electric":`brosse électrique dents`,tooth:`dent dentiste`,shower:`douche se laver`,bathtub:`bain baignoire`,"hand-wash":`lavage des mains`,toilet:`toilettes wc pot`,"hair-dryer":`sèche-cheveux coiffure`,"content-cut":`ciseaux coiffeur couper`,pill:`médicament pilule santé`,"medical-bag":`trousse santé médecin`,"hospital-box":`médecin santé`,stethoscope:`médecin docteur`,bandage:`pansement bobo`,thermometer:`thermomètre fièvre`,"book-open-variant":`livre lecture lire`,"book-education":`manuel école devoirs`,bookshelf:`bibliothèque livres`,library:`médiathèque bibliothèque`,school:`école classe`,"bag-personal":`cartable sac à dos`,pencil:`crayon écrire`,"lead-pencil":`crayon dessin`,notebook:`cahier devoirs`,calculator:`calcul maths`,abacus:`boulier compter`,alphabetical:`alphabet lettres lecture`,translate:`langue anglais traduction`,flask:`sciences expérience`,earth:`terre géographie planète`,palette:`peinture dessin couleurs`,brush:`pinceau peinture`,draw:`dessin dessiner`,"scissors-cutting":`découpage bricolage ciseaux`,piano:`piano instrument musique`,"guitar-acoustic":`guitare instrument musique`,violin:`violon instrument musique`,music:`musique chanson`,microphone:`chant micro`,headphones:`casque écouter`,soccer:`football foot ballon sport`,basketball:`basket ballon sport`,tennis:`tennis raquette sport`,swim:`natation piscine nager`,bike:`vélo bicyclette`,run:`course courir sport`,"dance-ballroom":`danse`,karate:`judo karaté sport`,horse:`cheval équitation poney`,skateboard:`skate planche`,"gamepad-variant":`jeux vidéo console manette`,puzzle:`puzzle jeu`,"cards-playing":`cartes jeu de société`,"dice-5":`dé jeu de société`,"chess-knight":`échecs jeu`,"toy-brick":`lego briques jouets`,"teddy-bear":`nounours peluche jouets doudou`,kite:`cerf-volant jouer`,television:`télé film dessin animé`,movie:`film cinéma`,popcorn:`popcorn cinéma`,cat:`chat animal`,dog:`chien animal promener`,"dog-side":`chien promenade`,fish:`poisson aquarium`,rabbit:`lapin animal`,bird:`oiseau animal`,paw:`patte animal nourrir`,bone:`os chien`,sprout:`pousse plante jardin`,flower:`fleur jardin`,"watering-can":`arrosoir arroser plantes`,tree:`arbre jardin`,leaf:`feuille ramasser jardin`,grass:`herbe gazon pelouse`,mower:`tondeuse tondre pelouse`,shovel:`pelle jardin`,hammer:`marteau bricolage`,"hammer-wrench":`outils bricolage réparer`,wrench:`clé réparer bricolage`,screwdriver:`tournevis bricolage`,"saw-blade":`scie bricolage`,"format-paint":`peindre peinture murs`,lightbulb:`ampoule lumière`,"power-plug":`prise électricité`,water:`eau`,"water-pump":`plomberie fuite`,"pipe-wrench":`plombier plomberie`,home:`maison`,"home-variant":`maison logis`,sofa:`canapé salon`,door:`porte`,"window-closed":`fenêtre vitres`,garage:`garage`,key:`clé clés`,car:`voiture`,"car-wash":`laver la voiture`,"gas-station":`essence plein carburant`,bus:`bus transport`,train:`train voyage`,airplane:`avion voyage vacances`,"bag-suitcase":`valise bagages voyage`,beach:`plage vacances mer`,tent:`camping tente`,map:`carte voyage`,passport:`passeport papiers`,calendar:`calendrier date`,"calendar-check":`rendez-vous agenda`,"clock-outline":`heure horloge`,alarm:`réveil alarme`,bell:`cloche rappel`,phone:`téléphone appeler appel`,email:`courriel mail lettre`,mailbox:`boîte aux lettres courrier`,"file-document":`papiers document administratif`,cash:`argent payer`,"piggy-bank":`tirelire économies`,"credit-card":`carte bancaire payer`,gift:`cadeau anniversaire`,"cake-variant":`gâteau anniversaire`,"party-popper":`fête`,balloon:`ballon fête`,heart:`cœur amour`,star:`étoile`,"emoticon-happy":`content sourire`,"hand-heart":`aider coup de main`,"account-group":`famille groupe`,"baby-face":`bébé`,"baby-carriage":`poussette bébé`,"human-male-child":`enfant`,"weight-lifter":`sport musculation`,meditation:`calme yoga`,church:`église`,"hospital-building":`hôpital`,laptop:`ordinateur`,cellphone:`portable smartphone`,printer:`imprimante imprimer`,camera:`photo appareil`,umbrella:`parapluie pluie`,"weather-sunny":`soleil beau temps`,snowflake:`neige hiver`,"pine-tree":`sapin noël`,candle:`bougie`}}},ut=[`fr`,`en`],dt={fr:`fr-FR`,en:`en-GB`},ft=`fr`;function pt(e){return typeof e==`string`&&ut.includes(e)}function mt(e){if(!e)return null;let t=e.toLowerCase().split(/[-_]/)[0];return pt(t)?t:`en`}function ht(e,t){return pt(e)?e:mt(t)??ft}function gt(e){let t=typeof document<`u`?document.documentElement?.lang:``,n=typeof navigator<`u`?navigator.language:``;return ht(void 0,e||t||n)}var _t={fr:lt,en:rt},vt=[{code:`fr`,nom:`Français`},{code:`en`,nom:`English`}],yt=`fr`,bt=!1,xt=/* @__PURE__ */ new Set;function St(){return yt}function Ct(){return dt[yt]}function wt(){return _t[yt]}function Tt(e,t=!1){if(t&&(bt=!0),e!==yt){yt=e;for(let e of[...xt])e()}}function Et(e){return xt.add(e),()=>{xt.delete(e)}}function Dt(){return bt}var w=wt();Et(()=>{w=wt()});var Ot={setTimeout:(e,t)=>setTimeout(e,t),clearTimeout:e=>clearTimeout(e)};function T(e){return{...e(),recalculer:e}}function kt(e,t){if(e&&typeof e==`object`&&t in e)return e[t]}function At(e){return e&&typeof e==`object`&&`error`in e?e.error:void 0}function E(e){if(typeof e==`number`)return e;for(let t of[e,At(e)]){let e=kt(t,`code`);if(typeof e==`string`||typeof e==`number`)return e}}function jt(e){for(let t of[e,At(e)]){let e=kt(t,`champs`);if(Array.isArray(e))return e.filter(e=>typeof e==`string`)}return[]}function Mt(e){if(E(e)!==`etoiles_insuffisantes`)return null;for(let t of[e,At(e)]){let e=kt(t,`manque`);if(typeof e==`number`&&Number.isInteger(e)&&e>0)return e}return null}function Nt(e){for(let t of[e,At(e)]){let e=kt(t,`message`);if(typeof e==`string`&&e.trim())return e}}function Pt(e){let t=Nt(e);if(St()===`fr`)return t;let n=w.erreurs.serveur;switch(E(e)){case`unauthorized`:return n.unauthorized;case`invalid_format`:return n.invalid_format;case`conflict`:return n.conflict;case`not_found`:return n.not_found;case`limite_en_cours`:return n.limite_en_cours;case`etoiles_insuffisantes`:{let t=Mt(e);return t===null?n.autre:n.etoiles_insuffisantes(t)}case`limite_envies`:return n.limite_envies;default:return t===void 0?void 0:n.autre}}function Ft(e,t=!0){let n=E(e),r=Pt(e),i=w.erreurs;switch(n){case`unauthorized`:case`invalid_format`:return{titre:i.refusee,texte:r??i.inattendue};case`limite_en_cours`:case`limite_envies`:return{titre:i.limite,texte:r??i.inattendue};case`version_conflict`:return{titre:i.conflitVersion,texte:i.conflitVersionTexte};case`conflict`:return{titre:i.impossible,texte:r??i.inattendue};case`not_found`:return{titre:i.introuvable,texte:r??i.inattendue};case`not_loaded`:return{titre:i.indisponible,texte:w.etat.nonCharge};case 3:return{titre:i.connexionPerdue,texte:t?i.deplacementPerdu:i.actionPerdue};default:return{titre:i.erreur,texte:r??i.inattendue}}}function D(e,t){customElements.get(e)||customElements.define(e,t)}var It=3e5,Lt=864e5,Rt=e=>String(e).padStart(2,`0`);function zt(e){return`${e.getFullYear()}-${Rt(e.getMonth()+1)}-${Rt(e.getDate())}`}function Bt(e){return`${Rt(e.getHours())}:${Rt(e.getMinutes())}`}function Vt(e){let[t,n,r]=e.split(`-`).map(Number);return new Date(t,(n??1)-1,r??1)}function Ht(e,t){return Math.round((Vt(t).getTime()-Vt(e).getTime())/Lt)}function Ut(e,t){if(e.statut===`fait`||!e.echeance)return!1;let n=zt(t);return e.echeance.date<n?!0:e.echeance.date>n?!1:e.echeance.heure!==null&&e.echeance.heure<Bt(t)}var Wt=/* @__PURE__ */ new Map;function Gt(e,t){let n=Ct(),r=`${n}|${e}`,i=Wt.get(r);return i||(i=new Intl.DateTimeFormat(n,t),Wt.set(r,i)),i}var Kt=()=>Gt(`jour`,{weekday:`long`}),qt=()=>Gt(`court`,{day:`numeric`,month:`short`}),Jt=()=>Gt(`long`,{day:`numeric`,month:`long`,year:`numeric`});function Yt(e){return qt().format(Vt(e.slice(0,10)))}function Xt(e){return qt().format(new Date(e))}function Zt(e){return Jt().format(new Date(e))}function Qt(e,t){let n=Ht(zt(t),e);return n===0?w.temps.aujourdhui:n===1?w.temps.demain:n===-1?w.temps.hier:n>1&&n<=6?Kt().format(Vt(e)):Yt(e)}function $t(e,t){let n=Qt(e.date,t);return e.heure?w.temps.aHeure(n,e.heure):n}function en(e,t){return e.statut!==`en_attente`||!e.attente?.relance_le?!1:!!e.attente.relance_faite||e.attente.relance_le<=zt(t)}function tn(e,t,n,r){if(!n||e.statut!==`fait`||!e.fait_le||e.verification?.etat===`a_verifier`)return!1;let i=new Date(e.fait_le).getTime();return!Number.isNaN(i)&&t.getTime()-i>r*Lt}var O=()=>w.modeles;function nn(e,t){return e.ordre===t.ordre?e.cree_le===t.cree_le?e.id<t.id?-1:+(e.id>t.id):e.cree_le<t.cree_le?-1:1:e.ordre-t.ordre}function rn(e){return[...e.modeles?.values()??[]].filter(e=>!e.archive).sort(nn)}function an(e){return[...e.modeles?.values()??[]].filter(e=>e.archive).sort(nn)}function on(e,t,n){let r=[...e];if(t<0||t>=r.length)return r;let[i]=r.splice(t,1);return r.splice(Math.max(0,Math.min(n,r.length)),0,i),r}function sn(e){switch(e.type){case`aujourd_hui`:return O().echeances.aujourdhui;case`demain`:return O().echeances.demain;case`dans_n_jours`:return O().echeances.dansJours(e.jours??1);default:return O().echeances.aucune}}function cn(e,t){let n=sn(e.echeance);return e.echeance.type===`aucune`||!e.contenu.heure?n:t?w.temps.aHeure(n,e.contenu.heure):`${n} ${e.contenu.heure}`}function ln(e,t){let n=t.membres.get(e);return n?n.archive?O().archive(n.prenom):n.prenom:e}function un(e,t){return e.membres.length?e.membres.map(e=>ln(e,t)).join(`, `):O().personne}function dn(e,t){return e.contenu.nature??t.projets.get(e.contenu.projet)?.nature_par_defaut??`coup_de_main`}function fn(e,t){return t.groupes.get(e.contenu.groupe??``)?.nom??e.contenu.groupe??``}function pn(e,t){let n=[e.pour===`groupe`?O().court.groupe(fn(e,t)):e.pour===`ensemble`?O().court.ensemble(un(e,t)):O().court.chacun(un(e,t)),cn(e,!1)],r=t.projets.get(e.contenu.projet);return r&&n.push(r.nom),dn(e,t)===`coup_de_main`&&n.push(`★`),n.join(` · `)}function mn(e,t){let n=O().clair,r=[e.pour===`groupe`?n.groupe(fn(e,t)):e.pour===`ensemble`?n.ensemble(un(e,t)):n.chacun(un(e,t)),cn(e,!0)],i=t.projets.get(e.contenu.projet);i&&r.push(i.nom),r.push(dn(e,t)===`coup_de_main`?n.coupDeMain:n.obligatoire);let a=`${r.join(` · `)}.`;return e.pour===`chacun`?`${a} ${n.pasDeSecond}`:a}function hn(e,t){let n=[],r=t.projets.get(e.contenu.projet);if(r?.archive&&n.push(O().avertissements.projet(r.nom)),e.pour===`groupe`){let r=t.groupes.get(e.contenu.groupe??``);return r?.archive&&n.push(O().avertissements.groupe(r.nom)),n}let i=e.membres.map(e=>t.membres.get(e)).filter(e=>!!e?.archive);for(let e of i)n.push(O().avertissements.membre(e.prenom));return e.membres.length&&!e.membres.some(e=>t.membres.get(e)?.archive===!1)&&n.push(O().avertissements.aucunMembre),n}function gn(e,t){let n=t.projets.get(e.contenu.projet);if(n?.archive)return O().inutilisable.projet(n.nom);if(e.pour===`groupe`){let n=t.groupes.get(e.contenu.groupe??``);return n?.archive?O().inutilisable.groupe(n.nom):null}return e.membres.some(e=>t.membres.get(e)?.archive===!1)?null:O().inutilisable.membres}function _n(e,t){return[...t.membres.values()].filter(t=>!t.archive&&(t.role===`enfant`||e.membres.includes(t.id))).map(t=>({membre:t,coche:e.membres.includes(t.id)}))}function vn(e){let t=[{type:`aujourd_hui`,jours:null},{type:`demain`,jours:null},{type:`aucune`,jours:null}];return e.echeance.type===`dans_n_jours`&&t.push({type:`dans_n_jours`,jours:e.echeance.jours}),t}function yn(e,t){return e.type===t.type&&(e.type!==`dans_n_jours`||e.jours===t.jours)}function bn(e,t,n){let r={};return e.pour!==`groupe`&&!On(e.membres,t)&&(r.membres=[...t]),yn(e.echeance,n)||(r.echeance={...n}),r}function xn(e,t,n){if(e.pour===`groupe`)return O().choisir.creerGroupe(fn(e,n));if(!t.length)return O().choisir.personne;let r=t.map(e=>n.membres.get(e)?.prenom??e);return O().choisir.creerPour(w.grammaire.enumerer(r))}function Sn(e,t){return{titre:``,projet:t,description:``,priorite:`normale`,etiquettes:[],groupe:null,heure:null,picto:null,nature:e.projets.get(t)?.nature_par_defaut??`coup_de_main`}}function Cn(e){return[...e.projets.values()].find(e=>!e.archive)?.id??``}function wn(e){return{nom:``,contenu:Sn(e,Cn(e)),pour:`chacun`,membres:[],echeance:{type:`aujourd_hui`,jours:null}}}function Tn(e,t){return{nom:e.nom,contenu:{...e.contenu,etiquettes:[...e.contenu.etiquettes],nature:dn(e,t)},pour:e.pour,membres:[...e.membres],echeance:{...e.echeance}}}function En(e,t,n){let r=e.groupe&&!e.assignes.length?e.groupe:null,i={type:`aucune`,jours:null};if(e.echeance){let n=Ht(t,e.echeance.date);n===0?i={type:`aujourd_hui`,jours:null}:n===1?i={type:`demain`,jours:null}:n>1&&(i={type:`dans_n_jours`,jours:Math.min(n,365)})}return{nom:e.titre,contenu:{titre:e.titre,projet:e.projet,description:e.description,priorite:e.priorite,etiquettes:[...e.etiquettes],groupe:r,heure:i.type===`aucune`?null:e.echeance?.heure??null,picto:e.picto,nature:e.nature??n.projets.get(e.projet)?.nature_par_defaut??`coup_de_main`},pour:r?`groupe`:`chacun`,membres:r?[]:[...e.assignes],echeance:i}}function Dn(e,t){let n=e.contenu.titre.trim(),r=e.pour===`groupe`?e.contenu.groupe:null;return{nom:n.slice(0,60),contenu:{...e.contenu,titre:n,groupe:r,heure:e.echeance.type===`aucune`?null:e.contenu.heure||null,etiquettes:[...e.contenu.etiquettes],nature:dn(e,t)},pour:e.pour,membres:e.pour===`groupe`?[]:[...e.membres],echeance:{type:e.echeance.type,jours:e.echeance.type===`dans_n_jours`?e.echeance.jours:null}}}function On(e,t){return JSON.stringify(e)===JSON.stringify(t)}function kn(e,t){let n={};return e.nom!==t.nom&&(n.nom=t.nom),On({...e.contenu},t.contenu)||(n.contenu=t.contenu),e.pour!==t.pour&&(n.pour=t.pour),On(e.membres,t.membres)||(n.membres=t.membres),On({type:e.echeance.type,jours:e.echeance.jours??null},t.echeance)||(n.echeance=t.echeance),n}function An(e,t){return{type:e,jours:e===`dans_n_jours`?t.jours??1:t.jours}}function jn(e,t){if(!t)return null;for(let[n,r]of Object.entries(t))if(n.startsWith(`button.`)&&r?.attributes?.modele_id===e)return n;return null}function Mn(e,t,n){let r=e=>n.membres.get(e)?.prenom??e,i=e.pour===`chacun`?t.tickets.flatMap(e=>e.assignes.slice(0,1)):e.pour===`ensemble`?[...t.tickets[0]?.assignes??[]]:[],a=e.contenu.groupe??``;return O().messages.application({nom:e.nom,pour:e.pour,crees:i.map(r),sautes:t.membres_sautes.map(r),groupe:n.groupes.get(a)?.nom??a,groupeCree:e.pour===`groupe`&&t.tickets.length>0})}function Nn(e,t){return O().messages.annulation(e,t)}var k=class extends Ke{_arreterLangue;createRenderRoot(){return this}connectedCallback(){super.connectedCallback(),this._arreterLangue??=Et(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this._arreterLangue?.(),this._arreterLangue=void 0}},Pn={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Fn=e=>(...t)=>({_$litDirective$:e,values:t}),In=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},Ln=`important`,Rn=` !`+Ln,A=Fn(class extends In{constructor(e){if(super(e),e.type!==Pn.ATTRIBUTE||e.name!==`style`||e.strings?.length>2)throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.")}render(e){return Object.keys(e).reduce((t,n)=>{let r=e[n];return r==null?t:t+`${n=n.includes(`-`)?n:n.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g,`-$&`).toLowerCase()}:${r};`},``)}update(e,[t]){let{style:n}=e.element;if(this.ft===void 0)return this.ft=new Set(Object.keys(t)),this.render(t);for(let e of this.ft)t[e]??(this.ft.delete(e),e.includes(`-`)?n.removeProperty(e):n[e]=null);for(let e in t){let r=t[e];if(r!=null){this.ft.add(e);let t=typeof r==`string`&&r.endsWith(Rn);e.includes(`-`)||t?n.setProperty(e,t?r.slice(0,-11):r,t?Ln:``):n[e]=r}}return v}}),zn=[{id:`renard`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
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
`},{id:`ours`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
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
`},{id:`chat`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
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
`},{id:`lapin`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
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
`},{id:`panda`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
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
`},{id:`grenouille`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<circle cx="40" cy="44" r="17" fill="#86d07f" stroke="#5aa653" stroke-width="2"/><circle cx="80" cy="44" r="17" fill="#86d07f" stroke="#5aa653" stroke-width="2"/>
<ellipse cx="60" cy="76" rx="44" ry="32" fill="#86d07f" stroke="#5aa653" stroke-width="2"/>
<circle cx="40" cy="44" r="10" fill="#ffffff"/><circle cx="41" cy="45" r="6" fill="#1d2a1c"/><circle cx="42.8" cy="43" r="2" fill="#ffffff"/>
<circle cx="80" cy="44" r="10" fill="#ffffff"/><circle cx="81" cy="45" r="6" fill="#1d2a1c"/><circle cx="82.8" cy="43" r="2" fill="#ffffff"/>
<ellipse cx="33" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<path d="M42 80 Q60 96 78 80" stroke="#2f5a2b" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</svg>
`},{id:`poussin`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<path d="M56 30q2-14 8-2M60 30q8-12 12 1" stroke="#e6a800" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="60" cy="70" r="42" fill="#ffd84d" stroke="#e6b800" stroke-width="2"/>
<ellipse cx="45" cy="66" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="64" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="66" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="64" r="1.8" fill="#ffffff"/>
<ellipse cx="33" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<path d="M53 76 L67 76 L60 85 Z" fill="#ff9f43" stroke="#ff9f43" stroke-width="2" stroke-linejoin="round"/>
</svg>
`},{id:`koala`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<circle cx="24" cy="50" r="21" fill="#a9b4c2" stroke="#808b9a" stroke-width="2"/><circle cx="96" cy="50" r="21" fill="#a9b4c2" stroke="#808b9a" stroke-width="2"/>
<circle cx="24" cy="50" r="12" fill="#ead9e3"/><circle cx="96" cy="50" r="12" fill="#ead9e3"/>
<ellipse cx="60" cy="72" rx="38" ry="35" fill="#a9b4c2" stroke="#808b9a" stroke-width="2"/>
<ellipse cx="45" cy="64" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="62" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="64" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="62" r="1.8" fill="#ffffff"/>
<ellipse cx="33" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="87" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<ellipse cx="60" cy="79" rx="9" ry="11.5" fill="#4a4452"/><ellipse cx="57" cy="75" rx="2.5" ry="3" fill="#ffffff" opacity="0.5"/>
<path d="M56 94q4 3 8 0" stroke="#4a4452" stroke-width="2" fill="none" stroke-linecap="round"/>
</svg>
`},{id:`chien`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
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
`},{id:`souris`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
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
`},{id:`pingouin`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<path d="M55 31q5-10 10 0" stroke="#232c40" stroke-width="3" fill="none" stroke-linecap="round"/>
<ellipse cx="60" cy="70" rx="42" ry="39" fill="#34405a" stroke="#232c40" stroke-width="2"/>
<path d="M60 54c-6-12-31-10-31 12c0 18 14 32 31 32s31-14 31-32c0-22-25-24-31-12z" fill="#ffffff"/>
<ellipse cx="45" cy="68" rx="5" ry="6" fill="#2b2233"/><circle cx="46.8" cy="66" r="1.8" fill="#ffffff"/>
<ellipse cx="75" cy="68" rx="5" ry="6" fill="#2b2233"/><circle cx="76.8" cy="66" r="1.8" fill="#ffffff"/>
<ellipse cx="37" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/><ellipse cx="83" cy="82" rx="7" ry="4.5" fill="#ff8fab" opacity="0.6"/>
<path d="M51 77q9-6 18 0q-9 9-18 0z" fill="#ffa53b" stroke="#e08a1e" stroke-width="1.6" stroke-linejoin="round"/>
</svg>
`},{id:`hibou`,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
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
`}];function Bn(e){return w.donnees.avatars[e.id]}var Vn=new Map(zn.map(e=>[e.id,e])),Hn=/* @__PURE__ */ new Map;function Un(e){return e?Vn.get(e):void 0}function Wn(e){let t=Un(e);if(!t)return null;let n=Hn.get(t.id);return n||(n=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(t.svg.trim())}`,Hn.set(t.id,n)),n}var Gn={idee:`#7650c4`,a_faire:`#56636f`,en_cours:`#b56f00`,en_attente:`#c0375b`,fait:`#21804a`},Kn=/^#[0-9a-fA-F]{6}$/;function j(e){return e&&Kn.test(e)?e:`#8d99a6`}var qn=o`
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
  /* Vert et rouge fixes sous le texte blanc : ceux d'un thème peuvent être trop clairs. */
  .bouton.succes {
    background: #21804a;
    border-color: #21804a;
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
    color: color-mix(in srgb, #7650c4 50%, var(--kf-texte));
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
    background: #21804a;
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
    background: #b0304f;
    border-color: #b0304f;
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
  .heure-apparition > label,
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
    color: color-mix(in srgb, #7650c4 50%, var(--kf-texte));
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
  /* P3-f : le choix « Langue », en tête des Options. */
  .ligne-langue {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 4px 0 12px;
  }
  .choix-langue {
    align-self: flex-start;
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
  /* Pistes fixes : le curseur est blanc avec tous les thèmes. */
  .interrupteur {
    position: relative;
    flex: none;
    width: 52px;
    height: 32px;
    border-radius: 99px;
    border: 0;
    background: #6b7785;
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
    background: #21804a;
  }
  .interrupteur[aria-checked="true"] span {
    left: 24px;
  }
  .etroit .grille-parametres {
    /* minmax(0, …) : un contenu trop large ne peut plus élargir la colonne. */
    grid-template-columns: minmax(0, 1fr);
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
  /* P3-i : « À partir de », juste sous le premier choix « Le jour prévu » et
     avant le second. Deux colonnes : le second choix à droite, sur la première
     rangée, le champ sous le premier ; une colonne : l'ordre du document. */
  .choix-apparitions > .choix-base[data-valeur="des_que_faite"] {
    grid-column: 2;
    grid-row: 1;
  }
  .choix-apparitions > .heure-apparition {
    grid-column: 1;
  }
  dialog.plein-ecran .choix-apparitions > .choix-base[data-valeur="des_que_faite"],
  dialog.plein-ecran .choix-apparitions > .heure-apparition {
    grid-column: auto;
    grid-row: auto;
  }
  .heure-apparition {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 4px 0 0 12px;
    padding-left: 12px;
    border-left: 3px solid color-mix(in srgb, var(--kf-primaire) 35%, transparent);
  }
  .ligne-heure-apparition {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  dialog.plein-ecran .heure-apparition {
    margin-left: 0;
  }
  /* Cible de 44 × 44 px au moins (« Vider » est un lien-bouton). */
  .lien.vider-heure-apparition {
    min-width: 44px;
    min-height: 44px;
    padding: 0 6px;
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
    /* 1.6.0 : un titre sans espace ne pousse pas la ligne au-delà du bord. */
    overflow-wrap: anywhere;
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
`;D(`kf-icone`,class extends k{static properties={icone:{type:String},repli:{type:String}};constructor(){super(),this.icone=``,this.repli=``}render(){return this.icone&&customElements.get(`ha-icon`)?g`<ha-icon .icon=${this.icone}></ha-icon>`:this.repli?g`<span aria-hidden="true">${this.repli}</span>`:y}});var Jn=/^(?:https:\/\/|\/local\/|\/api\/image\/)[^\s"'<>\\()]+$/;function Yn(e){return e.trim().split(/\s+/).filter(Boolean).slice(0,2).map(e=>[...e][0]?.toUpperCase()??``).join(``)}D(`kf-avatar`,class extends k{static properties={membre:{attribute:!1},taille:{type:Number},pointille:{type:Boolean},texte:{type:String}};constructor(){super(),this.membre=null,this.taille=28,this.pointille=!1,this.texte=``}render(){let e=this.membre,t=`${this.taille}px`,n=`${Math.max(10,Math.round(this.taille*.38))}px`;if(!e)return g`<span
        class="avatar ${this.pointille?`pointille`:``}"
        style=${A({width:t,height:t,fontSize:n})}
        aria-hidden="true"
        >${this.texte}</span
      >`;let r=j(e.couleur),i=A({width:t,height:t,fontSize:n,background:`color-mix(in srgb, ${r} 22%, var(--kf-surface))`,boxShadow:`0 0 0 1.5px ${r}`,color:`var(--kf-texte)`}),a=e.avatar??``,o=Wn(e.avatar_kawaii),s;return s=o?g`<img class="kawaii-img" src=${o} alt="" />`:Jn.test(a)&&!a.split(/[?#]/)[0].split(`/`).includes(`..`)?g`<img src=${a} alt="" loading="lazy" />`:a.startsWith(`mdi:`)?g`<kf-icone .icone=${a} .repli=${Yn(e.prenom)}></kf-icone>`:Yn(e.prenom),g`<span class="avatar" style=${i} title=${e.prenom} aria-hidden="true"
      >${s}</span
    >`}});var Xn=/^mdi:[a-z0-9-]+$/,Zn=`\\p{Extended_Pictographic}[\\uFE0E\\uFE0F]?[\\u{1F3FB}-\\u{1F3FF}]?(?:[\\u{E0020}-\\u{E007E}]+\\u{E007F})?`,Qn=RegExp(`^(?:${Zn}(?:\\u200D${Zn})*|[\\u{1F1E6}-\\u{1F1FF}]{2}|[0-9#*]\\uFE0F?\\u20E3)$`,`u`);function $n(e){let t=Intl.Segmenter;return t?[...new t(Ct(),{granularity:`grapheme`}).segment(e)].length:+!!e}function er(e){return typeof e==`string`?Xn.test(e)?!0:[...e].length<=32&&Qn.test(e)&&$n(e)===1:!1}function M(e){return!e||!er(e)?null:e.startsWith(`mdi:`)?`mdi`:`emoji`}function tr(e){return Xn.test(e)}function nr(e,t,n){let r=t.projets.get(e.projet),i=M(e.picto),a=i===`emoji`?e.picto:i===`mdi`&&e.picto?g`<kf-icone .icone=${e.picto} .repli=${e.picto.slice(4)}></kf-icone>`:g`<kf-icone .icone=${r?.icone??`mdi:clipboard-text-outline`}></kf-icone>`,o=j(r?.couleur);return g`<span
    class="vignette-modele"
    aria-hidden="true"
    style=${A({width:`${n}px`,height:`${n}px`,background:`${o}1f`,color:o})}
    >${a}</span
  >`}D(`kf-menu-modeles`,class extends k{static properties={ctx:{attribute:!1},modeles:{attribute:!1},choisirInitial:{attribute:!1},_choisi:{state:!0},_membres:{state:!0},_echeance:{state:!0}};surAppliquer=()=>void 0;surGerer=()=>void 0;surFermer=()=>void 0;constructor(){super(),this.modeles=[],this.choisirInitial=null,this._choisi=null,this._membres=[],this._echeance={type:`aucune`,jours:null}}firstUpdated(){if(this.choisirInitial){let e=this.modeles.find(e=>e.id===this.choisirInitial);e&&this._ouvrirChoix(e)}this._focusTitre()}_focusTitre(){this.updateComplete.then(()=>{this.querySelector(this._choisi?`.titre-choisir`:`.titre-feuille`)?.focus()})}_ouvrirChoix(e){this._choisi=e.id,this._membres=_n(e,this.ctx.etat).filter(e=>e.coche).map(e=>e.membre.id),this._echeance={...e.echeance},this._focusTitre()}_retour(){let e=this._choisi;this._choisi=null,this.updateComplete.then(()=>{this.querySelector(`[data-choisir="${e}"]`)?.focus()})}_basculer(e){this._membres=this._membres.includes(e)?this._membres.filter(t=>t!==e):[...this.ctx.etat.membres.keys()].filter(t=>t===e||this._membres.includes(t))}_surTouche=e=>{e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),this.surFermer())};_ligne(e){let{etat:t,actif:n}=this.ctx,r=gn(e,t),i=!n||r!==null;return g`<li class="ligne-modele ${r?`grisee`:``}" data-modele=${e.id}>
      <button
        type="button"
        class="appliquer-modele"
        ?disabled=${i}
        @click=${()=>this.surAppliquer(e.id,{})}
      >
        ${nr(e.contenu,t,42)}
        <span class="textes-modele">
          <span class="nom-modele">${e.nom}</span>
          <span class="resume-modele">${r??pn(e,t)}</span>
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
    </li>`}_liste(){let e=w.modeles.feuille;return this.modeles.length?g`<p class="consigne-modeles">${e.consigne}</p>
      <ul class="liste-modeles">
        ${this.modeles.map(e=>this._ligne(e))}
      </ul>`:g`<div class="feuille-vide">
        <p>${e.vide}</p>
        <button type="button" class="lien" @click=${()=>this.surGerer()}>${e.creerUn}</button>
      </div>`}_choix(e){let{etat:t,actif:n}=this.ctx,r=w.modeles.choisir,i=e.pour===`groupe`,a=xn(e,this._membres,t),o=n&&(i||this._membres.length>0);return g`<div class="encadre-choisir">
      <h3 class="titre-choisir" tabindex="-1" id="titre-choisir">
        ${e.contenu.picto&&!e.contenu.picto.startsWith(`mdi:`)?g`<span aria-hidden="true">${e.contenu.picto}</span> `:y}${e.nom}
      </h3>
      ${i?g`<p class="pour-groupe">${r.pourGroupe(t.groupes.get(e.contenu.groupe??``)?.nom??``)}</p>`:g`<span class="intitule-choisir">${e.pour===`ensemble`?r.ensemble:r.pourChacun}</span>
            <div class="puces-membres">
              ${_n(e,t).map(({membre:e})=>{let t=this._membres.includes(e.id);return g`<button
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
        ${vn(e).map(e=>{let t=yn(e,this._echeance),n=e.type===`dans_n_jours`?r.segments.dans_n_jours(e.jours??1):r.segments[e.type];return g`<button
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
          @click=${()=>{o&&this.surAppliquer(e.id,bn(e,this._membres,this._echeance))}}
        >
          ${a}
        </button>
      </div>
    </div>`}render(){let e=w.modeles.feuille,t=this._choisi?this.modeles.find(e=>e.id===this._choisi):void 0,n=this.ctx.etroit;return g`<div class="voile-modeles ${n?``:`transparent`}" @click=${()=>this.surFermer()}></div>
      <section
        class="feuille-modeles ${n?`feuille-bas`:`dialogue-modeles`}"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-feuille-modeles"
        @keydown=${this._surTouche}
      >
        ${n?g`<span class="poignee-feuille" aria-hidden="true"></span>`:y}
        <div class="tete-feuille">
          <h2 class="titre-feuille" id="titre-feuille-modeles" tabindex="-1">${e.titre}</h2>
          <button type="button" class="lien gerer-modeles" @click=${()=>this.surGerer()}>${e.gerer}</button>
          <button type="button" class="fermer-invisible" aria-label=${e.fermer} @click=${()=>this.surFermer()}>
            ${e.fermer}
          </button>
        </div>
        ${t?this._choix(t):this._liste()}
      </section>`}});var{I:rr}=Ue,ir=e=>e,ar=e=>e.strings===void 0,or=()=>document.createComment(``),sr=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new rr(r.insertBefore(or(),i),r.insertBefore(or(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=ir(e).nextSibling;ir(r).insertBefore(e,i),e=t}}}return n},cr=(e,t,n=e)=>(e._$AI(t,n),e),lr={},ur=(e,t=lr)=>e._$AH=t,dr=e=>e._$AH,fr=e=>{e._$AR(),e._$AA.remove()},N=Fn(class extends In{constructor(e){if(super(e),e.type!==Pn.PROPERTY&&e.type!==Pn.ATTRIBUTE&&e.type!==Pn.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!ar(e))throw Error("`live` bindings can only contain a single expression")}render(e){return e}update(e,[t]){if(t===v||t===y)return t;let n=e.element,r=e.name;if(e.type===Pn.PROPERTY){if(t===n[r])return v}else if(e.type===Pn.BOOLEAN_ATTRIBUTE){if(!!t===n.hasAttribute(r))return v}else if(e.type===Pn.ATTRIBUTE&&n.getAttribute(r)===t+``)return v;return ur(e),t}});function P(e){if(e&&!e.open){if(typeof e.showModal==`function`)try{e.showModal();return}catch{}e.setAttribute(`open`,``)}}function pr(e){return e.target instanceof HTMLDialogElement}function mr(e,t){return`${e}:${t}`}function hr(e){return new Map(e.map(e=>[e.id,e]))}function gr(e){return{protocole:e.protocole,moi:e.moi,reglages:e.reglages,membres:hr(e.membres),groupes:hr(e.groupes),projets:hr(e.projets),tickets:hr(e.tickets),recurrences:hr(e.recurrences??[]),pierresTombales:/* @__PURE__ */ new Map,etoiles:new Map(Object.entries(e.etoiles??{})),gains:/* @__PURE__ */ new Map,modeles:e.modeles?hr(e.modeles):null,derniersCrees:/* @__PURE__ */ new Set,enviesProposees:e.envies_proposees?hr(e.envies_proposees):null,assistants:e.assistants??null}}function _r(e,t){return{...e,derniersCrees:new Set(t)}}function vr(e,t){let n=e.tickets.get(t.id);if(t.archive_le)return n&&n.version>t.version?e:yr(e,t.id,t.version);if(n&&n.version>=t.version)return e;let r=e.pierresTombales.get(t.id);if(r!==void 0&&r>=t.version)return e;let i=new Map(e.tickets);return i.set(t.id,t),{...e,tickets:i}}function yr(e,t,n){let r=new Map(e.tickets);r.delete(t);let i=new Map(e.pierresTombales),a=Math.max(n,i.get(t)??0);i.delete(t),i.set(t,a);for(let e of i.keys()){if(i.size<=256)break;i.delete(e)}return{...e,tickets:r,pierresTombales:i,gains:br(e.gains,t)}}function br(e,t){let n=`${t}:`,r=null;for(let t of e.keys())t.startsWith(n)&&(r??=new Map(e),r.delete(t));return r??e}function F(e,t,n){let r=new Map(e);return n===null?r.delete(t):r.set(t,n),r}function xr(e,t){switch(t.collection){case`ticket`:{if(t.action===`supprime`)return t.id?yr(e,t.id,1/0):e;let n=t.objet;return n?t.action===`archive`?yr(e,n.id,n.version):vr(e,n):e}case`membre`:case`groupe`:case`projet`:{let n=t.id??t.objet?.id;if(!n)return e;let r=t.action===`supprime`?null:t.objet;return t.collection===`membre`?{...e,membres:F(e.membres,n,r)}:t.collection===`groupe`?{...e,groupes:F(e.groupes,n,r)}:{...e,projets:F(e.projets,n,r)}}case`reglages`:return t.objet?{...e,reglages:t.objet}:e;case`recurrence`:return Cr(e,t);case`etoiles`:return Er(e,t);case`modele`:return wr(e,t);case`envie_proposee`:return Tr(e,t);case`assistants`:return Sr(e,t);default:return e}}function Sr(e,t){let n=t.objet;return!e.assistants||!n||n.version<e.assistants.version?e:{...e,assistants:{...n}}}function Cr(e,t){let n=t.objet,r=t.id??n?.id;if(!r)return e;if(t.action===`supprime`||!n)return e.recurrences.has(r)?{...e,recurrences:F(e.recurrences,r,null)}:e;let i=e.recurrences.get(r);return i&&i.version>=n.version?e:{...e,recurrences:F(e.recurrences,r,n)}}function wr(e,t){if(!e.modeles)return e;let n=t.objet,r=t.id??n?.id;if(!r)return e;if(t.action===`supprime`||!n)return e.modeles.has(r)?{...e,modeles:F(e.modeles,r,null)}:e;let i=e.modeles.get(r);return i&&i.version>=n.version?e:{...e,modeles:F(e.modeles,r,n)}}function Tr(e,t){if(!e.enviesProposees)return e;let n=t.objet,r=t.id??n?.id;if(!r)return e;if(t.action===`supprime`||!n)return e.enviesProposees.has(r)?{...e,enviesProposees:F(e.enviesProposees,r,null)}:e;let i=e.enviesProposees.get(r);return i&&i.version>=n.version?e:{...e,enviesProposees:F(e.enviesProposees,r,n)}}function Er(e,t){let n=t.objet,r=t.id??n?.membre_id;if(!r)return e;let i=F(e.etoiles,r,t.action===`supprime`?null:n),a=(t.mouvements??[]).filter(e=>e.type===`gain`&&e.ticket_id!==null);if(!a.length)return{...e,etoiles:i};let o=new Map(e.gains);for(let e of a){let t=mr(e.ticket_id,e.membre);o.set(t,(o.get(t)??0)+1)}return{...e,etoiles:i,gains:o}}function Dr(e,t){return t.reduce(xr,e)}function Or(e,t){return{...e,moi:t}}function kr(e,t){return e.ordre===t.ordre?e.cree_le===t.cree_le?e.id<t.id?-1:+(e.id>t.id):e.cree_le<t.cree_le?-1:1:e.ordre-t.ordre}function I(e){return[...e].sort(kr)}var Ar=/^person\.[a-z0-9_]+$/;function jr(e){return Ar.test(e)}function Mr(e){return e?Object.entries(e).filter(([e])=>Ar.test(e)).map(([e,t])=>{let n=t?.attributes??{};return{entityId:e,nom:typeof n.friendly_name==`string`?n.friendly_name:e,utilisateurId:typeof n.user_id==`string`?n.user_id:null}}).sort((e,t)=>e.nom.localeCompare(t.nom,Ct())):null}function Nr(e,t){let n=w.parametres.membres.raisons;return t.map(t=>{let r=null;return e&&t.id===e.utilisateur_id?r=null:t.raisons.includes(`inexistant`)?r=n.inexistant:t.ecran?r=n.ecran:t.actif?t.membre_id&&t.membre_id!==e?.id&&(r=n.lie):r=n.desactive,{id:t.id,nom:t.nom,raison:r}})}function Pr(e,t,n){if(!e?.utilisateurId)return null;let r=Nr(t,n).find(t=>t.id===e.utilisateurId);return r&&r.raison===null?r.id:null}function Fr(e,t){return e.assignes.includes(t)||e.pris_par===t||e.cree_par===t}function Ir(e,t){for(let n of e.tickets.values())if(Fr(n,t))return!0;return!1}function Lr(e,t){for(let n of e.tickets.values())if(n.groupe===t)return!0;return!1}function Rr(e,t){return I([...e.tickets.values()].filter(e=>e.statut!==`fait`&&e.assignes.includes(t)))}function zr(e,t){return I([...e.tickets.values()].filter(e=>e.statut!==`fait`&&e.groupe===t))}function Br(e,t){if(!e)return null;for(let[n,r]of Object.entries(e))if(n.startsWith(`todo.`)&&r?.attributes?.projet_id===t)return n;return null}function Vr(e,t){let n=0;for(let r of e.tickets.values())r.projet===t&&r.statut!==`fait`&&(n+=1);return n}var Hr=[`#c2410c`,`#1d4ed8`,`#7e22ce`,`#be185d`,`#4f46e5`,`#b45309`,`#0891b2`,`#65a30d`];function Ur(e,t){let n={};for(let r of Object.keys(t))JSON.stringify(t[r])!==JSON.stringify(e[r])&&(n[r]=t[r]);return n}function L(e,t){let n=E(e);if(n===3)return{champs:{},global:`${w.erreurs.connexionPerdue} : ${w.erreurs.actionPerdue}`};let r=Pt(e)??w.erreurs.inattendue,i={};if(n===`invalid_format`)for(let n of jt(e)){let e=n.replace(/\[\d+\]/g,``).split(`.`)[0];t.includes(e)&&(i[e]??=r)}return{champs:i,global:Object.keys(i).length?null:r}}function Wr(e){if(!e?.length)return y;let t=w.parametres,n=e.length-5;return g`<div class="liste-ouverts">
    <span>${t.ouvertsAReassigner}</span>
    <ul>
      ${e.slice(0,5).map(e=>g`<li>${e}</li>`)}
      ${n>0?g`<li class="mention">${t.etAutres(n)}</li>`:y}
    </ul>
  </div>`}function R(e,t){return t?g`<span class="erreur-champ" id=${e}>${t}</span>`:y}function Gr(e,t,n,r){return g`<div class="champ-fiche">
    <span id=${e} class="etiquette-champ">${w.parametres.membres.couleur}</span>
    <div class="palette" role="radiogroup" aria-labelledby=${e}>
      ${Hr.map(e=>g`<button
          type="button"
          role="radio"
          class="pastille-couleur"
          aria-checked=${e===t?`true`:`false`}
          aria-label=${e}
          style=${A({background:e})}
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
    ${R(`${e}-erreur`,r)}
  </div>`}var Kr=0;D(`kf-confirmation-inline`,class extends k{static properties={texte:{type:String},libelle:{type:String},danger:{type:Boolean},occupe:{type:Boolean}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;_id=`kf-confirmation-${++Kr}`;constructor(){super(),this.texte=``,this.libelle=``,this.danger=!1,this.occupe=!1}firstUpdated(){this.querySelector(`button.annuler`)?.focus()}_touche=e=>{e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),this.surAnnuler())};render(){return g`<div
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
    </div>`}});var qr=[{id:`jouets`,emoji:`🧸`},{id:`dents`,emoji:`🪥`},{id:`lit`,emoji:`🛏️`},{id:`table`,emoji:`🍽️`},{id:`linge`,emoji:`🧺`},{id:`animal`,emoji:`🐱`},{id:`chien`,emoji:`🐶`},{id:`devoirs`,emoji:`📚`},{id:`cartable`,emoji:`🎒`},{id:`instrument`,emoji:`🎹`},{id:`courses`,emoji:`🛒`},{id:`menage`,emoji:`🧹`},{id:`vaisselle`,emoji:`🧽`},{id:`poubelles`,emoji:`🗑️`},{id:`douche`,emoji:`🚿`},{id:`bain`,emoji:`🛁`},{id:`habits`,emoji:`👕`},{id:`plantes`,emoji:`🌱`},{id:`cuisine`,emoji:`🍳`},{id:`voiture`,emoji:`🚗`},{id:`sport`,emoji:`⚽`},{id:`dessin`,emoji:`🎨`},{id:`bricolage`,emoji:`🔧`},{id:`appel`,emoji:`📞`},{id:`cadeau`,emoji:`🎁`},{id:`vacances`,emoji:`🏖️`},{id:`medicament`,emoji:`💊`},{id:`dentiste`,emoji:`🦷`}];function Jr(e){return w.donnees.pictos[e.id]}var Yr=/* @__PURE__ */ `broom.vacuum.spray-bottle.washing-machine.tumble-dryer.hanger.tshirt-crew.shoe-sneaker.iron.dishwasher.silverware-fork-knife.silverware-clean.pot-steam.chef-hat.food-apple.food.bread-slice.cup.coffee.fridge.cart.basket.shopping.store.trash-can.recycle.delete-empty.bed.bed-king.sleep.toothbrush.toothbrush-electric.tooth.shower.bathtub.hand-wash.toilet.hair-dryer.content-cut.pill.medical-bag.hospital-box.stethoscope.bandage.thermometer.book-open-variant.book-education.bookshelf.library.school.bag-personal.pencil.lead-pencil.notebook.calculator.abacus.alphabetical.translate.flask.earth.palette.brush.draw.scissors-cutting.piano.guitar-acoustic.violin.music.microphone.headphones.soccer.basketball.tennis.swim.bike.run.dance-ballroom.karate.horse.skateboard.gamepad-variant.puzzle.cards-playing.dice-5.chess-knight.toy-brick.teddy-bear.kite.television.movie.popcorn.cat.dog.dog-side.fish.rabbit.bird.paw.bone.sprout.flower.watering-can.tree.leaf.grass.mower.shovel.hammer.hammer-wrench.wrench.screwdriver.saw-blade.format-paint.lightbulb.power-plug.water.water-pump.pipe-wrench.home.home-variant.sofa.door.window-closed.garage.key.car.car-wash.gas-station.bus.train.airplane.bag-suitcase.beach.tent.map.passport.calendar.calendar-check.clock-outline.alarm.bell.phone.email.mailbox.file-document.cash.piggy-bank.credit-card.gift.cake-variant.party-popper.balloon.heart.star.emoticon-happy.hand-heart.account-group.baby-face.baby-carriage.human-male-child.weight-lifter.meditation.church.hospital-building.laptop.cellphone.printer.camera.umbrella.weather-sunny.snowflake.pine-tree.candle`.split(`.`);function Xr(){let e=w.donnees.icones;return Yr.map(t=>({nom:`mdi:${t}`,mots:e[t]}))}function Zr(e){return e.normalize(`NFD`).replace(/\p{M}/gu,``).toLowerCase().trim()}function Qr(e,t=48){let n=Zr(e).split(/\s+/).filter(Boolean);return Xr().filter(e=>{let t=Zr(`${e.nom} ${e.mots}`);return n.every(e=>t.includes(e))}).slice(0,t)}D(`kf-recherche-icone`,class extends k{static properties={valeur:{type:String},_recherche:{state:!0}};surChoisir=()=>void 0;constructor(){super(),this.valeur=``,this._recherche=``}_picker(){return customElements.get(`ha-icon-picker`)?g`<div class="picker-ha">
      <ha-icon-picker
        .value=${this.valeur.startsWith(`mdi:`)?this.valeur:``}
        .label=${w.icones.picker}
        @value-changed=${e=>{let t=e.detail?.value??``;tr(t)&&this.surChoisir(t)}}
      ></ha-icon-picker>
    </div>`:y}render(){let e=this._recherche.trim(),t=Qr(e),n=tr(e)&&!t.some(t=>t.nom===e);return g`<div class="recherche-icone">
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
        ${n?g`<button
              type="button"
              role="option"
              class="icone-choix manuel"
              aria-selected="false"
              @click=${()=>this.surChoisir(e)}
            >
              ${w.icones.utiliser(e)}
            </button>`:y}
        ${t.map(e=>g`<button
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
        ${!t.length&&!n?g`<span class="mention">${w.icones.aucune}</span>`:y}
      </div>
    </div>`}});var $r=g`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M20 20l-4.8-4.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"></path>
</svg>`,ei=0;D(`kf-selecteur-picto`,class extends k{static properties={valeur:{attribute:!1},origine:{attribute:!1},desactive:{type:Boolean},ouvert:{type:Boolean},erreur:{type:String}};surChoisir=()=>void 0;_id=`kf-picto-${++ei}`;constructor(){super(),this.valeur=null,this.origine=null,this.desactive=!1,this.ouvert=!1,this.erreur=``}_choisir(e){this.surChoisir(e)}render(){let e=this.valeur,t=e?.startsWith(`mdi:`)?e:null,n=e=>!!e&&!e.startsWith(`mdi:`)&&!qr.some(t=>t.emoji===e),r=n(e)?e:n(this.origine)?this.origine:null;return g`<div class="selecteur-picto">
      <span id=${this._id} class="etiquette-champ"
        >${w.fiche.picto} <span class="aide">· ${w.fiche.pictoAide}</span></span
      >
      <div
        class="grille-pictos"
        role="radiogroup"
        aria-labelledby=${this._id}
        aria-invalid=${this.erreur?`true`:`false`}
        aria-describedby=${this.erreur?`${this._id}-erreur`:y}
      >
        ${qr.map(t=>g`<button
            type="button"
            role="radio"
            class="picto-choix"
            aria-checked=${e===t.emoji?`true`:`false`}
            aria-label=${Jr(t)}
            title=${Jr(t)}
            ?disabled=${this.desactive}
            @click=${()=>this._choisir(t.emoji)}
          >
            ${t.emoji}
          </button>`)}
        ${r?g`<button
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
            </button>`:y}
        ${t?g`<button
              type="button"
              role="radio"
              class="picto-choix mdi"
              aria-checked="true"
              aria-label=${t}
              title=${t}
              ?disabled=${this.desactive}
            >
              <kf-icone .icone=${t} .repli=${t.slice(4)}></kf-icone>
            </button>`:y}
        <button
          type="button"
          class="bouton petit chercher"
          aria-expanded=${this.ouvert?`true`:`false`}
          ?disabled=${this.desactive}
          @click=${()=>this.ouvert=!this.ouvert}
        >
          ${$r}${w.fiche.chercherIcone}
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
      ${this.erreur?g`<span class="erreur-champ" id="${this._id}-erreur">${this.erreur}</span>`:y}
      ${this.ouvert?g`<kf-recherche-icone
            .valeur=${t??``}
            .surChoisir=${e=>{this.ouvert=!1,this._choisir(e)}}
          ></kf-recherche-icone>`:y}
    </div>`}});function ti(e){return{nom:`titre`,"contenu.titre":`titre`,"contenu.picto":`picto`,pour:`pour`,membres:`membres`,"contenu.groupe":`groupe`,echeance:`echeance`,"echeance.type":`echeance`,"echeance.jours":`jours`,"contenu.heure":`heure`,"contenu.projet":`projet`,"contenu.priorite":`priorite`,"contenu.nature":`nature`,"contenu.description":`description`}[e.replace(/\[\d+\]/g,``)]??null}var ni=[`chacun`,`ensemble`,`groupe`],ri=[`aujourd_hui`,`demain`,`dans_n_jours`,`aucune`],ii=[`normale`,`haute`,`basse`],ai=[`obligatoire`,`coup_de_main`];D(`kf-fiche-modele`,class extends k{static properties={ctx:{attribute:!1},modele:{attribute:!1},initial:{attribute:!1},etats:{attribute:!1},dialogue:{type:Boolean},_b:{state:!0},_erreurs:{state:!0},_global:{state:!0},_envoi:{state:!0},_confirmation:{state:!0},_conflit:{state:!0}};appel=()=>Promise.resolve();surEnregistre=()=>void 0;surSupprime=()=>void 0;surFermer=()=>void 0;surRecharger=()=>void 0;constructor(){super(),this.modele=null,this.etats=null,this.dialogue=!1,this._erreurs={},this._global=null,this._envoi=!1,this._confirmation=!1,this._conflit=!1}willUpdate(e){e.has(`initial`)&&(this._b=JSON.parse(JSON.stringify(this.initial)),this._erreurs={},this._global=null,this._conflit=!1,this._confirmation=!1)}modifiee(){if(!this._b)return!1;let e=this.ctx.etat;return JSON.stringify(Dn(this._b,e))!==JSON.stringify(Dn(this.initial,e))}_maj(e){this._b={...this._b,...e}}_majContenu(e){this._b={...this._b,contenu:{...this._b.contenu,...e}}}_erreur(e){return R(`kf-modele-erreur-${e}`,this._erreurs[e])}_verifier(){let e=w.modeles.fiche,t={};if(this._b.contenu.titre.trim()||(t.titre=e.titreObligatoire),this._b.pour===`groupe`&&!this._b.contenu.groupe&&(t.groupe=e.groupeObligatoire),this._b.pour!==`groupe`&&!this._b.membres.length&&(t.membres=e.membresObligatoires),this._erreurs=t,Object.keys(t).length){let e=Object.keys(t)[0];return this.updateComplete.then(()=>this.querySelector(`[data-champ="${e}"]`)?.focus()),!1}return!0}_refus(e){let t=E(e);if(t===`version_conflict`){this._conflit=!0;return}if(t===3){this._global=`${w.erreurs.connexionPerdue} : ${w.erreurs.actionPerdue}`;return}let n=Pt(e)??w.erreurs.inattendue,r={};for(let t of jt(e)){let e=ti(t);e&&(r[e]??=n)}this._erreurs=r,this._global=Object.keys(r).length?null:n}async _enregistrer(e){if(e?.preventDefault(),this._envoi||!this._verifier())return;let t=this.ctx.etat,n=Dn(this._b,t);this._envoi=!0,this._global=null;try{let e;if(this.modele){let t=kn(this.modele,n);if(!Object.keys(t).length){this.surEnregistre(this.modele);return}e=await this.appel(`modele/modifier`,{modele_id:this.modele.id,version:this.modele.version,...t})}else e=await this.appel(`modele/creer`,{...n});e?.modele&&this.surEnregistre(e.modele)}catch(e){this._refus(e)}finally{this._envoi=!1}}async _archiver(){let e=this.modele;if(e&&!this._envoi){this._envoi=!0;try{let t=await this.appel(`modele/archiver`,{modele_id:e.id,version:e.version,archive:!e.archive});t?.modele&&this.surEnregistre(t.modele)}catch(e){this._refus(e)}finally{this._envoi=!1}}}async _supprimer(){let e=this.modele;if(e&&!this._envoi){this._envoi=!0;try{await this.appel(`modele/supprimer`,{modele_id:e.id,version:e.version}),this._confirmation=!1,this.surSupprime()}catch(e){this._confirmation=!1,this._refus(e)}finally{this._envoi=!1}}}_segments(e,t,n,r,i,a,o){return g`<div class="champ-fiche">
      <span id=${e} class="etiquette-champ">${t}</span>
      <div class="segment-fiche segments-modele" role="radiogroup" aria-labelledby=${e}>
        ${n.map((e,t)=>g`<button
            type="button"
            role="radio"
            data-valeur=${e}
            data-champ=${t===0?o:y}
            aria-checked=${e===r?`true`:`false`}
            ?disabled=${this._envoi}
            @click=${()=>a(e)}
          >
            ${i(e)}
          </button>`)}
      </div>
      ${this._erreur(o)}
    </div>`}_qui(){let{etat:e}=this.ctx,t=this._b,n=w.modeles.fiche;if(t.pour===`groupe`){let r=[...e.groupes.values()].filter(e=>!e.archive||e.id===t.contenu.groupe);return g`<div class="champ-fiche">
        <label for="kf-modele-groupe">${n.groupe}</label>
        <select
          id="kf-modele-groupe"
          class="champ"
          data-champ="groupe"
          .value=${N(t.contenu.groupe??``)}
          @change=${e=>this._majContenu({groupe:e.target.value||null})}
        >
          <option value="" ?selected=${!t.contenu.groupe}></option>
          ${r.map(e=>g`<option value=${e.id} ?selected=${e.id===t.contenu.groupe}>
              ${e.archive?w.archives.mention(e.nom):e.nom}
            </option>`)}
        </select>
        ${this._erreur(`groupe`)}
      </div>`}let r=[...e.membres.values()].filter(e=>!e.archive||t.membres.includes(e.id));return g`<div class="champ-fiche">
      <span id="kf-modele-membres" class="etiquette-champ">${n.membres}</span>
      <div class="groupe-puces" role="group" aria-labelledby="kf-modele-membres">
        ${r.map((n,r)=>{let i=t.membres.includes(n.id);return g`<button
            type="button"
            class="puce membre"
            data-membre=${n.id}
            data-champ=${r===0?`membres`:y}
            aria-pressed=${i?`true`:`false`}
            @click=${()=>this._maj({membres:i?this._b.membres.filter(e=>e!==n.id):[...e.membres.keys()].filter(e=>e===n.id||this._b.membres.includes(e))})}
          >
            <kf-avatar .membre=${n} .taille=${24}></kf-avatar>${n.archive?w.modeles.archive(n.prenom):n.prenom}
          </button>`})}
      </div>
      ${this._erreur(`membres`)}
    </div>`}_dansHA(){let e=w.modeles.fiche,t=this.modele,n;if(!t)n=e.boutonApres;else if(t.archive)n=e.boutonArchive;else{let r=jn(t.id,this.etats);if(!r)n=e.boutonApres;else{let[i,a,o]=e.boutonHA(r,t.nom);n=g`${i}<code class="entite-bouton">${a}</code>${o}`}}return g`<div class="encadre-ha">
      <strong>${e.dansHA}</strong>
      <p>${n}</p>
    </div>`}_actions(){let e=w.modeles.fiche,t=this.modele,n=this._envoi||!this.ctx.actif;return this._confirmation&&t?g`<div class="actions-modele">
        <kf-confirmation-inline
          .texte=${e.confirmerSupprimer(t.nom)}
          .libelle=${e.boutonSupprimer}
          .danger=${!0}
          .occupe=${this._envoi}
          .surConfirmer=${()=>void this._supprimer()}
          .surAnnuler=${()=>this._confirmation=!1}
        ></kf-confirmation-inline>
      </div>`:g`<div class="actions-modele">
      <button type="submit" class="bouton primaire enregistrer-modele" ?disabled=${n}>
        ${this._envoi?e.envoi:e.enregistrer}
      </button>
      ${t?g`<button type="button" class="bouton archiver-modele" ?disabled=${n} @click=${()=>void this._archiver()}>
            ${t.archive?e.desarchiver:e.archiver}
          </button>`:y}
      ${this.dialogue?g`<button type="button" class="bouton fermer-modele" @click=${()=>this.surFermer()}>${e.fermer}</button>`:y}
      <span class="espace"></span>
      ${t?g`<button
            type="button"
            class="bouton supprimer-modele"
            ?disabled=${n}
            @click=${()=>this._confirmation=!0}
          >
            ${e.supprimer}
          </button>`:y}
    </div>`}_formulaire(){let{etat:e}=this.ctx,t=this._b,n=w.modeles.fiche,r=[...e.projets.values()].filter(e=>!e.archive||e.id===t.contenu.projet),i=t.echeance.type===`aucune`;return g`<form class="fiche-modele-form" novalidate @submit=${e=>void this._enregistrer(e)}>
      <h2 id="kf-fiche-modele-titre" tabindex="-1">${this.modele?n.modifier(this.modele.nom):n.nouveau}</h2>
      ${this._conflit?g`<div class="bandeau alerte conflit-modele" role="alert">
            ${n.conflit}
            <button type="button" class="bouton petit" @click=${()=>this.surRecharger()}>${n.recharger}</button>
          </div>`:y}
      ${this._global?g`<div class="bandeau erreur" role="alert">${this._global}</div>`:y}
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
            .value=${N(t.contenu.titre)}
            @input=${e=>this._majContenu({titre:e.target.value})}
          />
          ${this.modele&&this.modele.nom!==this.modele.contenu.titre?g`<span class="mention">${n.nomDifferent(this.modele.nom)}</span>`:y}
          ${this._erreur(`titre`)}
        </div>
      </div>
      ${this._segments(`kf-modele-pour`,n.pourQui,ni,t.pour,e=>g`<span class="libelle-segment">${n.pour[e].libelle}</span><span class="aide-segment">${n.pour[e].aide}</span>`,e=>this._maj({pour:e}),`pour`)}
      ${this._qui()}
      <div class="grille-modele">
        <div class="champ-fiche">
          <label for="kf-modele-echeance">${n.echeance}</label>
          <select
            id="kf-modele-echeance"
            class="champ"
            data-champ="echeance"
            .value=${N(t.echeance.type)}
            @change=${e=>this._maj({echeance:An(e.target.value,this._b.echeance)})}
          >
            ${ri.map(e=>g`<option value=${e} ?selected=${e===t.echeance.type}>${n.echeances[e]}</option>`)}
          </select>
          ${this._erreur(`echeance`)}
          ${t.echeance.type===`dans_n_jours`?g`<label for="kf-modele-jours" class="sous-champ">${n.jours}</label>
                <input
                  id="kf-modele-jours"
                  class="champ"
                  data-champ="jours"
                  type="number"
                  min="1"
                  max=${365}
                  .value=${N(String(t.echeance.jours??1))}
                  @input=${e=>{let t=Number.parseInt(e.target.value,10);this._maj({echeance:{type:`dans_n_jours`,jours:Number.isNaN(t)?null:t}})}}
                />
                ${this._erreur(`jours`)}`:y}
        </div>
        <div class="champ-fiche">
          <label for="kf-modele-heure">${n.heure}</label>
          <input
            id="kf-modele-heure"
            class="champ"
            data-champ="heure"
            type="time"
            ?disabled=${i}
            .value=${N(i?``:t.contenu.heure??``)}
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
            .value=${N(t.contenu.projet)}
            @change=${t=>{let n=t.target.value,r=this.modele?this._b.contenu.nature:e.projets.get(n)?.nature_par_defaut??null;this._majContenu({projet:n,nature:r})}}
          >
            ${r.map(e=>g`<option value=${e.id} ?selected=${e.id===t.contenu.projet}>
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
            .value=${N(t.contenu.priorite)}
            @change=${e=>this._majContenu({priorite:e.target.value})}
          >
            ${ii.map(e=>g`<option value=${e} ?selected=${e===t.contenu.priorite}>${n.priorites[e]}</option>`)}
          </select>
        </div>
      </div>
      ${this._segments(`kf-modele-nature`,n.nature,ai,t.contenu.nature??`coup_de_main`,e=>n.natures[e],e=>this._majContenu({nature:e}),`nature`)}
      <div class="champ-fiche">
        <label for="kf-modele-description">${n.description}</label>
        <textarea
          id="kf-modele-description"
          class="champ"
          data-champ="description"
          rows="3"
          .value=${N(t.contenu.description)}
          @input=${e=>this._majContenu({description:e.target.value})}
        ></textarea>
        ${this._erreur(`description`)}
      </div>
      ${t.contenu.etiquettes.length?g`<div class="etiquettes-modele">
            <span>${n.etiquettes}</span>
            ${t.contenu.etiquettes.map(e=>g`<span class="etiquette"
                >${e}<button
                  type="button"
                  class="retirer-etiquette"
                  aria-label=${n.retirerEtiquette(e)}
                  @click=${()=>this._majContenu({etiquettes:this._b.contenu.etiquettes.filter(t=>t!==e)})}
                >
                  ×
                </button></span
              >`)}
          </div>`:y}
      <div class="encadre-clair" role="note" aria-labelledby="kf-modele-clair">
        <strong id="kf-modele-clair">${n.enClair}</strong>
        <p class="resume-clair">${mn(t,e)}</p>
      </div>
      ${this._dansHA()} ${this._actions()}
      <p class="mention note-modele">${n.note}</p>
    </form>`}render(){return this._b?this.dialogue?g`<dialog
      class="fiche-modele dialogue-fiche-modele"
      aria-labelledby="kf-fiche-modele-titre"
      @cancel=${e=>{e.preventDefault(),this.surFermer()}}
      @click=${e=>pr(e)&&this.surFermer()}
    >
      ${this._formulaire()}
    </dialog>`:g`<section class="fiche-modele carte-param" aria-labelledby="kf-fiche-modele-titre">
        ${this._formulaire()}
      </section>`:y}firstUpdated(){this.dialogue&&(P(this.querySelector(`dialog`)),this.querySelector(`#kf-fiche-modele-titre`)?.focus())}});var z=[`idee`,`a_faire`,`en_cours`,`en_attente`,`fait`],oi=[`assignation`,`fait_enfant`,`idee`,`relance`,`verification`];function si(e,t){return e.profil===`ecran`?t?{profil:`enfant`,membreId:t,ecranPartage:!0}:{profil:`ecran`,membreId:null,ecranPartage:!1}:{profil:e.profil,membreId:e.membre_id,ecranPartage:!1}}function ci(e){return e.profil===`lecteur`||e.profil===`ecran`}var li=[`a_faire`,`en_cours`,`en_attente`,`fait`];function ui(e,t,n){return e.profil===`parent`?!0:e.profil!==`enfant`||!e.membreId?!1:t.assignes.includes(e.membreId)&&li.includes(t.statut)&&li.includes(n)}function di(e,t){let n=0;for(let r of e.tickets.values())r.statut===`en_cours`&&r.assignes.includes(t)&&(n+=1);return n}function fi(e,t){return e.profil!==`enfant`||!e.membreId||!t.reglages.limite_en_cours_active?!1:di(t,e.membreId)>=t.reglages.limite_en_cours}function pi(e,t,n,r){return n!==`en_cours`||t.statut===`en_cours`?!1:fi(e,r)}var mi=[`a_faire`,`en_cours`,`en_attente`];function hi(e,t,n){if(e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId||!t.groupe||t.assignes.length>0||!mi.includes(t.statut))return!1;let r=n.groupes.get(t.groupe);return!(!r||r.archive||!r.membres.includes(e.membreId)||t.statut===`en_cours`&&fi(e,n))}function gi(e,t){return e.profil!==`parent`&&e.profil!==`enfant`||!e.membreId?!1:t.groupe!==null&&t.pris_par===e.membreId&&t.assignes.length===1&&t.assignes[0]===e.membreId&&t.statut===`a_faire`}function _i(e,t){return e.profil===`parent`&&t.statut===`idee`}var vi=_i;function yi(e,t,n,r){return r.filter(r=>r!==t.statut&&ui(e,t,r)&&!pi(e,t,r,n))}function bi(e){return e.profil===`parent`}function xi(e){return e.profil===`parent`?`complet`:e.profil===`enfant`&&e.membreId?`simplifie`:null}function Si(e,t,n){let r=xi(e);return r===`complet`?[...n]:r===`simplifie`?n.filter(e=>e===`idee`&&t.reglages.boite_a_idees||e===`a_faire`&&t.reglages.enfants_creent_directement):[]}function Ci(e,t){return e.profil===`parent`||e.profil===`enfant`&&e.membreId!==null&&t.boite_a_idees}function wi(e,t){return e.profil===`enfant`&&e.membreId!==null&&t.boite_a_idees&&t.etoiles_actives!==!1}function Ti(e){return e.administration&&e.profil===`parent`}function Ei(){return{type:`globale`,projets:null,membres:null,groupe:null,regroupement:`aucun`,recherche:``}}function Di(e){return{type:`projet`,projets:e?[e]:null,membres:null,groupe:null,regroupement:`personne`,recherche:``}}function Oi(e){return{type:`personne`,projets:null,membres:[e],groupe:null,regroupement:`personne`,recherche:``}}function ki(e){return{type:`personne`,projets:null,membres:null,groupe:e,regroupement:`personne`,recherche:``}}function Ai(e,t){return e.type===`personne`&&e.groupe===null&&t.membreId!==null&&e.membres?.length===1&&e.membres[0]===t.membreId}function ji(e){return e.groupes.get(`enfants`)??[...e.groupes.values()].find(e=>e.regle_auto===`enfant`)??null}function Mi(e,t){return e.profil===`ecran`?{vue:ki(ji(t)?.id??null),bandeau:null}:(e.profil===`parent`||e.profil===`enfant`)&&e.membre_id?{vue:Oi(e.membre_id),bandeau:null}:e.profil===`parent`?{vue:Ei(),bandeau:`sans_membre`}:{vue:Ei(),bandeau:`lecture`}}function Ni(e,t){let{archiver_fait:n,archiver_fait_apres_jours:r}=e.reglages;return[...e.tickets.values()].filter(e=>!tn(e,t,n,r))}function B(e){return e.normalize(`NFD`).replace(/[̀-ͯ]/g,``).toLowerCase().trim()}function Pi(e,t,n){return!!(e.assignes.some(e=>t.has(e))||e.assignes.length===0&&(e.groupe&&n.groupes.get(e.groupe)?.membres.some(e=>t.has(e))||e.statut===`idee`&&e.cree_par&&t.has(e.cree_par)))}function Fi(e,t){return e.groupe?[...t.groupes.get(e.groupe)?.membres??[]]:e.membres}function Ii(e){return{membres:e.groupe?[]:[...e.membres??[]],groupes:[...e.groupe?[e.groupe]:[],...e.filtres?.groupes??[]],sansResponsable:e.filtres?.sansResponsable===!0}}function Li(e,t){return e.assignes.length||e.groupe?!1:!(e.statut===`idee`&&e.cree_par&&t.membres.has(e.cree_par))}function Ri(e,t,n){if(t===`sans_date`)return!e.echeance;if(!e.echeance)return!1;if(t===`en_retard`)return Ut(e,n);let r=Ht(zt(n),e.echeance.date);return t===`aujourdhui`?r===0:r>=0&&r<=7}function zi(e,t){let n=e.projets?new Set(e.projets):null,r=B(e.recherche),i=e.filtres??{},a=i.etiquettes?new Set(i.etiquettes.map(B)):null;return e=>(!n||n.has(e.projet))&&(!r||B([e.titre,...e.etiquettes].join(` `)).includes(r))&&(!i.priorites||i.priorites.includes(e.priorite))&&(!i.echeances||i.echeances.some(n=>Ri(e,n,t)))&&(!i.natures||i.natures.includes(e.nature))&&(!a||e.etiquettes.some(e=>a.has(B(e))))}function Bi(e,t,n){let r=Ni(e,n).filter(zi(t,n)),i=Fi(t,e);if(t.type!==`personne`&&(t.filtres?.groupes||t.filtres?.sansResponsable)){let n=Ii(t),i=new Set(n.groupes),a=/* @__PURE__ */ new Set([...n.membres,...n.groupes.flatMap(t=>e.groupes.get(t)?.membres??[])]);r=r.filter(t=>Pi(t,a,e)||t.groupe!==null&&i.has(t.groupe)||n.sansResponsable&&Li(t,e))}else if(i){let n=new Set(i);r=r.filter(r=>Pi(r,n,e)||t.groupe!==null&&r.groupe===t.groupe)}return r}function Vi(e){let t=Object.fromEntries(z.map(e=>[e,[]]));for(let n of I(e))t[n.statut].push(n);return t}function Hi(e,t){let n=[],r=/* @__PURE__ */ new Set;for(let i of t.projets.values()){let t=e.filter(e=>e.projet===i.id);t.forEach(e=>r.add(e.id)),t.length!==0&&n.push({cle:`projet:${i.id}`,type:`projet`,titre:i.nom,projet:i,archive:i.archive,tickets:I(t)})}let i=e.filter(e=>!r.has(e.id));return i.length&&n.push({cle:`projet:?`,type:`sans`,titre:w.carte.projetInconnu,tickets:I(i)}),n}function Ui(e,t){return e.filter(e=>e.assignes.includes(t)||e.statut===`idee`&&e.assignes.length===0&&e.cree_par===t)}function Wi(e,t,n){let r=n.membres?new Set(n.membres):null,i=[],a=/* @__PURE__ */ new Set;for(let o of t.membres.values()){if(r&&!r.has(o.id))continue;let t=Ui(e,o.id);t.forEach(e=>a.add(e.id)),(t.length!==0||n.garderVides&&!o.archive)&&i.push({cle:`membre:${o.id}`,type:`membre`,titre:o.archive?w.archives.mention(o.prenom):o.prenom,membre:o,tickets:I(t)})}if(!n.complets)return i;let o=/* @__PURE__ */ new Map;for(let t of e)a.has(t.id)||t.assignes.length>0||!t.groupe||t.statut===`idee`||(o.set(t.groupe,[...o.get(t.groupe)??[],t]),a.add(t.id));let s=[...[...t.groupes.keys()].filter(e=>o.has(e)),...[...o.keys()].filter(e=>!t.groupes.has(e))];for(let e of s){let n=t.groupes.get(e),r=n?.nom??e;i.push({cle:`groupe:${e}`,type:`groupe`,titre:w.personne.aPrendreCouloir(r),groupe:n,tickets:I(o.get(e)??[])})}let c=e.filter(e=>!a.has(e.id));return c.length&&i.push({cle:`sans`,type:`sans`,titre:w.personne.sansResponsable,tickets:I(c)}),i}function Gi(e,t){return I(e.filter(e=>e.groupe===t&&e.assignes.length===0&&e.statut!==`idee`&&e.statut!==`fait`))}function Ki(e,t,n){let r=new Set(Fi(t,e)??[...e.membres.keys()]),i=[];for(let a of na(e)){if(!(t.groupe===a.id||a.membres.some(e=>r.has(e))))continue;let e=Gi(n,a.id);e.length&&i.push({groupe:a,tickets:e})}return i}function qi(e,t){let n=e.membres.get(t);if(!n||n.role!==`enfant`||!e.reglages.limite_en_cours_active)return null;let r=di(e,t),i=e.reglages.limite_en_cours;return{n:r,limite:i,atteint:r>=i}}var Ji=[`en_cours`,`a_faire`,`en_attente`];function Yi(e,t,n=z){let r=e.filter(e=>e.assignes.includes(t));return Ji.filter(e=>n.includes(e)).map(e=>w.personne.resumePartie[e](r.filter(t=>t.statut===e).length)).join(` · `)}function Xi(e,t,n=e.tickets.values()){let r=0;for(let e of n)(e.statut===`a_faire`||e.statut===`en_cours`)&&e.assignes.includes(t)&&(r+=1);return r}function Zi(e){let t=e.filter(e=>e.statut!==`idee`);return{total:t.length,idees:e.length-t.length,faits:t.filter(e=>e.statut===`fait`).length}}function Qi(e,t){return e.filter(e=>e.projet===t&&(e.statut===`a_faire`||e.statut===`en_cours`||e.statut===`en_attente`)).length}function $i(e,t){return w.compteur(e,t.archiver_fait?w.faitsRecents(t.archiver_fait_apres_jours):w.faitsTous)}function ea(e){return[...e.projets.values()].filter(e=>!e.archive)}function ta(e){return[...e.membres.values()].filter(e=>!e.archive)}function na(e){return[...e.groupes.values()].filter(e=>!e.archive)}function ra(e){return na(e).filter(e=>e.id!==`tout_le_monde`&&e.regle_auto!==`tous`)}var ia=`kanban-familial:mode-enfants`,aa=2e3;function oa(e){try{let t=e?.getItem(ia);return t===`allume`||t===`eteint`?t:`auto`}catch{return`auto`}}function sa(e,t){try{t===`auto`?e?.removeItem(ia):e?.setItem(ia,t)}catch{}}function ca(e,t){return e.length>0&&e.every(e=>t.membres.get(e)?.role===`enfant`)}function la(e,t,n,r){return e===`allume`?!0:e===`eteint`?!1:t.profil===`ecran`?!0:!n||n.type!==`personne`?!1:n.groupe?n.groupe===ji(r)?.id||ca(r.groupes.get(n.groupe)?.membres??[],r):ca(n.membres??[],r)}function ua(e){return e?`eteint`:`allume`}function da(e,t){return e.profil===`parent`?`simple`:e.profil===`ecran`?t?`maintenu`:`simple`:null}function V(e){return[...e.membres.values()].filter(e=>e.role===`enfant`&&!e.archive)}function fa(e,t){let n=V(e),r=t&&t.type===`personne`&&!t.groupe?t.membres??[]:[],i=n.filter(e=>r.includes(e.id));return i.length?i:n}function pa(e,t){let n=t?e.find(e=>e.id===t):void 0;return n?[n,...e.filter(e=>e!==n)]:[...e]}function ma(e,t){return I(e.filter(e=>e.assignes.includes(t)||e.assignes.length===0&&e.statut===`idee`&&e.cree_par===t))}function ha(e,t){if(!t)return null;let n=e.groupes.get(t);return!n||n.archive?null:n.membres.some(t=>{let n=e.membres.get(t);return n?.role===`enfant`&&!n.archive})?n:null}var ga=[`a_faire`,`en_cours`,`en_attente`];function _a(e,t){return I(t.filter(t=>t.assignes.length===0&&ga.includes(t.statut)&&ha(e,t.groupe)!==null))}function va(e,t,n){let r=ha(n,t.groupe);if(!r||e.profil===`lecteur`)return[];let i=r.membres.map(e=>n.membres.get(e)).filter(e=>e!==void 0&&e.role===`enfant`&&!e.archive);return e.profil===`enfant`&&!e.ecranPartage?i.filter(t=>t.id===e.membreId):i}function ya(e,t,n,r){return e.profil!==`parent`&&!hi({profil:`enfant`,membreId:r,ecranPartage:e.ecranPartage},t,n)}function ba(e,t,n,r){if(e.profil!==`parent`&&e.membreId!==r)return null;let i,a;if(t.statut===`a_faire`)[i,a]=[`commencer`,`en_cours`];else if(t.statut===`en_cours`)[i,a]=[`finir`,`fait`];else if(t.statut===`en_attente`)[i,a]=[`reprendre`,`en_cours`];else return null;return ui(e,t,a)?{type:i,statut:a,bloquee:pi(e,t,a,n)}:null}function xa(e,t,n){return e.membreId===n&&gi(e,t)}function Sa(e){return!e.some(e=>e.statut===`en_attente`)}var Ca=`M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z`,wa={idee:{d:`M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3`,plein:!1},a_faire:{d:`M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01`,plein:!1},en_cours:{d:`M8 5l11 7-11 7z`,plein:!0},en_attente:{d:`M9 5v14M15 5v14`,plein:!1},fait:{d:Ca,plein:!0}};function Ta(e,t=18){let n=wa[e];return g`<svg width=${t} height=${t} viewBox="0 0 24 24" aria-hidden="true">
    ${_`<path d=${n.d} stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill=${n.plein?`currentColor`:`none`}></path>`}
  </svg>`}function H(e=22,t=!0){return g`<svg class="etoile-svg ${t?`pleine`:`manquante`}" width=${e} height=${e} viewBox="0 0 24 24" aria-hidden="true">
    ${_`<path d=${Ca} stroke-width="1.6" stroke-linejoin="round"></path>`}
  </svg>`}function Ea(e=22){return g`<svg class="etoile-attente-svg" width=${e} height=${e} viewBox="0 0 24 24" aria-hidden="true">
    ${_`<path d=${Ca} stroke-width="1.6" stroke-dasharray="2.4 1.8" stroke-linejoin="round"></path>`}
  </svg>`}function U(e,t,n=!1,r=2.2){return g`<svg width=${t} height=${t} viewBox="0 0 24 24" aria-hidden="true">
    ${_`<path d=${e} stroke="currentColor" stroke-width=${r} stroke-linecap="round" stroke-linejoin="round" fill=${n?`currentColor`:`none`}></path>`}
  </svg>`}var Da=(e=20)=>U(`M8 5l11 7-11 7z`,e,!0),Oa=(e=20)=>U(Ca,e,!0),ka=(e=20)=>U(`M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3`,e),Aa=(e=20)=>U(wa.idee.d,e,!1,2),ja=(e=18)=>U(`M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM9 10h.01M15 10h.01M8.5 14.5a4.5 4.5 0 0 0 7 0`,e,!1,2.2),Ma=(e=14)=>U(`M8 3h8M9 3v6l-3 4h12l-3-4V3M12 13v8`,e),Na=(e=14)=>U(`M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7v5l3 2`,e,!1,2.4),W=(e=14)=>U(`M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9`,e),Pa=(e=14)=>U(`M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4`,e,!1,2.6),Fa=(e=20)=>U(`M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 4 15.5V12a1.5 1.5 0 0 1 3 0v2`,e),Ia=(e=22)=>U(`M3.5 9h17v11.5h-17zM2.5 9h19M12 9v11.5M12 9c-2.5 0-5-1.2-5-3.2 0-1.5 1.3-2.3 2.6-2C11.2 4.2 12 6.5 12 9zM12 9c2.5 0 5-1.2 5-3.2 0-1.5-1.3-2.3-2.6-2C12.8 4.2 12 6.5 12 9z`,e,!1,2);function La(e=54){return g`<svg class="cochon" width=${e} height=${e} viewBox="0 0 48 48" aria-hidden="true">
    ${_`<ellipse cx="23" cy="27" rx="15" ry="11.5" stroke="currentColor" stroke-width="2.2" class="corps"></ellipse>
    <path d="M14 18l-1.5-6 6 3.5" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" class="corps"></path>
    <rect x="36" y="23" width="6" height="7" rx="2.5" stroke="currentColor" stroke-width="2.2" class="corps"></rect>
    <path d="M17 37.5v4M29 37.5v4M19 15.5h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"></path>`}
    ${_`<circle cx="30" cy="24" r="1.6" fill="currentColor"></circle><circle cx="23" cy="8" r="4.5" fill="#f7c234" stroke="#b07a00" stroke-width="1.6"></circle>`}
  </svg>`}function Ra(e,t){return g`<svg class="etoile-envie ${t}" width=${e} height=${e} viewBox="0 0 24 24" aria-hidden="true">
    ${_`<path d=${Ca} stroke-width="1.8" stroke-linejoin="round" stroke-dasharray=${t===`manquante`?`2.4 1.8`:`none`}></path>`}
  </svg>`}var za=`M12 16.6C9 14.4 7.4 12.8 7.4 10.9a2.35 2.35 0 0 1 4.6-.8 2.35 2.35 0 0 1 4.6.8c0 1.9-1.6 3.5-4.6 5.7z`;function Ba(e=34,t=!0){return g`<svg class="jeton-envie ${t?`plein`:`pris`}" width=${e} height=${e} viewBox="0 0 24 24" aria-hidden="true">
    ${_`<circle cx="12" cy="12" r="10.4" stroke-width="2"></circle><path d=${za} stroke-width="1.5" stroke-linejoin="round"></path>`}
  </svg>`}var Va=(e=30)=>U(`M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6z`,e,!0,1.8),Ha=(e=22)=>U(`M15 5l-7 7 7 7`,e,!1,2.6),Ua=(e=20)=>U(`M12 19V5M6 11l6-6 6 6`,e,!1,2.4),Wa=(e=34)=>U(`M4 12l16-8-6 16-3-6z`,e,!1,2),Ga=g`<svg class="icone-eclair" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M11 15H6l7-14v8h5l-7 14v-8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"></path>
</svg>`,Ka=g`<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
  <path d="M9 3v12M3 9h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"></path>
</svg>`,qa=300;function Ja(e){switch(e){case`deconnecte`:return w.etat.deconnecte;case`indisponible`:return w.etat.indisponible;case`session_expiree`:return w.etat.sessionExpiree;default:return``}}var Ya=g`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"></path>
</svg>`,Xa=g`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`,Za=g`<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
  <path
    fill="currentColor"
    d="M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z"
  ></path>
</svg>`,Qa=g`<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;D(`kf-entete`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},epinglees:{attribute:!1},courante:{attribute:!1},etatClient:{type:String},etroit:{type:Boolean},menuVues:{type:Boolean},enfant:{attribute:!1},ecran:{type:Boolean},creation:{type:String},parametres:{type:Boolean},modeEnfants:{type:Boolean},interrupteur:{attribute:!1},aValider:{type:Number},aVerifier:{type:Number},retourAuto:{type:Boolean},titre:{attribute:!1},lienPanneau:{type:Boolean},menuHA:{type:Boolean},modeles:{type:Boolean},menuModeles:{type:Boolean},_maintien:{state:!0}};horloge=Ot;_minuterieMaintien=null;_ignorerClic=!1;_minuterieClic=null;surCreer=()=>void 0;surModeles=()=>void 0;surParametres=()=>void 0;surModeEnfants=()=>void 0;surAValider=()=>void 0;surAVerifier=()=>void 0;surRetourAuto=()=>void 0;surOnglet=()=>void 0;surRecherche=()=>void 0;surMenuVues=()=>void 0;surPasMoi=()=>void 0;surLienPanneau=()=>void 0;constructor(){super(),this.ctx=null,this.vue=null,this.epinglees=[],this.courante=null,this.etatClient=`arrete`,this.etroit=!1,this.menuVues=!1,this.enfant=null,this.ecran=!1,this.creation=``,this.modeles=!1,this.menuModeles=!1,this.parametres=!1,this.modeEnfants=!1,this.interrupteur=null,this.aValider=0,this.aVerifier=0,this.retourAuto=!1,this.titre=null,this.lienPanneau=!1,this.menuHA=!0,this._maintien=!1}disconnectedCallback(){super.disconnectedCallback(),this._arreterMaintien(),this._annulerOubliClic(),this._ignorerClic=!1}_debutMaintien(){this.interrupteur===`maintenu`&&this._minuterieMaintien===null&&(this._maintien=!0,this._minuterieMaintien=this.horloge.setTimeout(()=>{this._minuterieMaintien=null,this._maintien=!1,this._ignorerClic=!0,this.surModeEnfants()},aa))}_arreterMaintien(){this._minuterieMaintien!==null&&this.horloge.clearTimeout(this._minuterieMaintien),this._minuterieMaintien=null,this._maintien=!1}_annulerOubliClic(){this._minuterieClic!==null&&this.horloge.clearTimeout(this._minuterieClic),this._minuterieClic=null}_relachement(){this._arreterMaintien(),this._ignorerClic&&(this._annulerOubliClic(),this._minuterieClic=this.horloge.setTimeout(()=>{this._minuterieClic=null,this._ignorerClic=!1},qa))}_interrupteur(){let e=this.interrupteur;if(!e)return y;let t=e===`maintenu`,n=e=>e.key===`Enter`||e.key===` `;return g`<button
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
      <span class="icone-mode" aria-hidden="true">${ja(18)}</span>
      <span class="libelle-court">${w.enfants.mode}</span>
      ${t?g`<span class="visuellement-cache">${w.enfants.maintenir}</span>`:y}
    </button>`}_lienPanneau(){return this.lienPanneau?g`<a
      class="bouton lien-panneau"
      href="/kanban-familial"
      @click=${e=>{e.preventDefault(),this.surLienPanneau()}}
      ><span class="icone-lien" aria-hidden="true">${Qa}</span
      ><span class="libelle-court">${w.carteMurale.ouvrirKanban}</span></a
    >`:y}_titre(e,t=!1){let n=this.titre??e;return n?t?g`<h1 class="visuellement-cache">${n}</h1>`:g`<h1>${n}</h1>`:y}_boutonsP1d(){let e=this.ctx?.actif??!1;return g`${this._lienPanneau()}${this._interrupteur()}${this.retourAuto?g`<button
          type="button"
          class="bouton petit retour-auto"
          title=${w.enfants.retourAutoAide}
          @click=${()=>this.surRetourAuto()}
        >
          ${w.enfants.retourAuto}
        </button>`:y}${this.aValider>0?g`<button
          type="button"
          class="bouton a-valider-entete"
          aria-label=${w.enfants.aValider.boutonNombre(this.aValider)}
          @click=${()=>this.surAValider()}
        >
          <span class="icone-a-valider" aria-hidden="true">${Aa(18)}</span
          ><span class="libelle-court">${w.enfants.aValider.bouton}</span
          ><span class="nombre-a-valider" aria-hidden="true">${this.aValider}</span>
        </button>`:y}${this.aVerifier>0&&!this.modeEnfants?g`<button
          type="button"
          class="bouton a-valider-entete a-verifier-entete"
          aria-label=${w.verification.boutonNombre(this.aVerifier)}
          @click=${()=>this.surAVerifier()}
        >
          <span class="icone-a-verifier" aria-hidden="true">${Ea(18)}</span
          ><span class="libelle-court">${w.verification.bouton}</span
          ><span class="nombre-a-valider nombre-a-verifier" aria-hidden="true">${this.aVerifier}</span>
        </button>`:y}${this.modeles&&!this.etroit?g`<button
          type="button"
          class="bouton bouton-modeles-entete"
          data-modeles
          aria-expanded=${this.menuModeles?`true`:`false`}
          aria-haspopup="dialog"
          @click=${()=>this.surModeles()}
        >
          ${Ga}${w.modeles.bouton}
        </button>`:y}${this.creation?g`<button
          type="button"
          class="bouton primaire creer ${this.modeEnfants&&this.creation===`simplifie`?`idee-enfant`:``}"
          ?disabled=${!e}
          aria-label=${this.creation===`complet`?w.creation.nouveauTicket:w.creation.jaiUneIdee}
          @click=${()=>this.surCreer()}
        >
          + ${this.etroit&&!this.modeEnfants?y:this.creation===`complet`?w.creation.nouveauTicket:w.creation.jaiUneIdee}
        </button>`:y}
    ${this.parametres?g`<button
          type="button"
          class="bouton-icone roue"
          aria-label=${w.parametres.entree}
          title=${w.parametres.entree}
          @click=${()=>this.surParametres()}
        >
          ${Za}
        </button>`:y}`}_menuHA(){this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}_indicateur(){return g`<span class="puce-etat" role="status" aria-live="polite">${Ja(this.etatClient)}</span>`}_choixCourant(){return this.vue?this.courante?`enr:${this.courante}`:this.ctx&&Ai(this.vue,this.ctx.acteur)?`mes-taches`:this.vue.type:``}_qui(){return this.enfant?g`<span class="qui"
        ><kf-avatar .membre=${this.enfant} .taille=${36}></kf-avatar>${w.ecran.tuEs(this.enfant.prenom)}</span
      >
      <button type="button" class="bouton" @click=${()=>this.surPasMoi()}>${w.ecran.pasMoi}</button>`:y}_listeVues(){let e=this._choixCourant(),t=[...this.ctx?.acteur?.membreId?[[`mes-taches`,w.vues.mesTaches]]:[],[`globale`,w.vues.globale],[`projet`,w.vues.projet],[`personne`,w.vues.personne],...this.epinglees.map(e=>[`enr:${e.id}`,e.nom])];return g`<select
      class="liste-vues"
      aria-label=${w.vues.choisir}
      .value=${N(e)}
      @change=${e=>this.surOnglet(e.target.value)}
    >
      ${t.map(([t,n])=>g`<option value=${t} ?selected=${t===e}>${n}</option>`)}
    </select>`}_onglets(){let e=this.vue,t=[[`globale`,w.vues.globale],[`projet`,w.vues.projet],[`personne`,w.vues.personne]];return g`<nav class="onglets-vues" aria-label=${w.vues.menu}>
      ${t.map(([t,n])=>g`<button
          type="button"
          aria-current=${!this.courante&&e?.type===t?`page`:`false`}
          @click=${()=>this.surOnglet(t)}
        >
          ${n}
        </button>`)}
      ${this.epinglees.map(e=>g`<button
          type="button"
          data-vue=${e.id}
          aria-current=${this.courante===e.id?`page`:`false`}
          @click=${()=>this.surOnglet(`enr:${e.id}`)}
        >
          ${e.nom}
        </button>`)}
    </nav>`}_etroit(){let e=this.ctx?.acteur,t=e?.membreId?this.ctx?.etat.membres.get(e.membreId):void 0,n=!!this.vue&&!(this.ecran&&!this.enfant);return g`<header class="entete">
      ${this.menuHA?g`<button type="button" class="bouton-icone" aria-label=${w.mobile.menu} @click=${this._menuHA}>
            ${Ya}
          </button>`:y}
      ${this._titre(w.titre,n)}
      ${this._indicateur()}
      ${t&&!this.enfant?g`<kf-avatar .membre=${t} .taille=${36}></kf-avatar>`:y}
      ${n?this._listeVues():y}
      ${this.menuVues?g`<button type="button" class="bouton petit" @click=${()=>this.surMenuVues()}>
            ${w.vues.menu}
          </button>`:y}
      ${n?g`<span class="espace"></span>`:y}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}_enfants(){let e=this.vue&&this.ctx?.acteur.profil===`parent`?this.etroit?this._listeVues():this._onglets():y;return g`<header class="entete entete-enfants">
      ${this.etroit&&this.menuHA?g`<button type="button" class="bouton-icone" aria-label=${w.mobile.menu} @click=${this._menuHA}>
            ${Ya}
          </button>`:y}
      ${this._titre(w.enfants.titre)}
      ${e} ${this._indicateur()}
      <span class="espace"></span>
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}render(){if(this.modeEnfants)return this._enfants();if(this.etroit)return this._etroit();let e=this.vue,t=e&&!(this.ecran&&!this.enfant);return g`<header class="entete">
      ${this._titre(w.titre)}
      ${t?this._onglets():y}
      ${this._indicateur()}
      <span class="espace"></span>
      ${e&&(e.type===`globale`||this.ctx?.filtrable)?g`<label class="recherche">
            ${Xa}
            <input
              type="search"
              placeholder=${w.filtres.rechercher}
              aria-label=${w.filtres.rechercher}
              .value=${e.recherche}
              @input=${e=>this.surRecherche(e.target.value)}
            />
          </label>`:y}
      ${this.menuVues?g`<button type="button" class="bouton" aria-haspopup="dialog" @click=${()=>this.surMenuVues()}>
            ${w.vues.menu}
          </button>`:y}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`}});var $a=1e4;function eo(e,t){return e.projets.get(t)?.nature_par_defaut??`coup_de_main`}function to(e,t){return t&&e.projets.get(t)&&!e.projets.get(t)?.archive?t:[...e.projets.values()].find(e=>!e.archive)?.id??``}function no(e,t,n){return{titre:``,description:``,projet:n,statut:t,assignes:[],groupe:null,priorite:`normale`,echeanceDate:``,echeanceHeure:``,etiquettes:[],motif:``,relance:``,picto:null,nature:eo(e,n),natureTouchee:!1}}function ro(e,t){let n=e.statut===`idee`;return{titre:e.titre,description:e.description,projet:e.projet,statut:e.statut,assignes:[...e.assignes],groupe:e.groupe,priorite:e.priorite,echeanceDate:e.echeance?.date??``,echeanceHeure:e.echeance?.heure??``,etiquettes:[...e.etiquettes],motif:e.attente?.motif??``,relance:e.attente?.relance_le??``,picto:e.picto,nature:n?eo(t,e.projet):e.nature,natureTouchee:!n}}function io(e,t){return e.natureTouchee?e.nature:eo(t,e.projet)}function ao(e,t,n){return{...e,projet:t,nature:e.natureTouchee?e.nature:eo(n,t)}}function oo(e,t){return{...e,nature:t,natureTouchee:!0}}function so(e){return e.echeanceDate?{date:e.echeanceDate,heure:e.echeanceHeure||null}:null}function co(e){return{motif:e.motif.trim(),relance_le:e.relance||null}}var lo=(e,t)=>JSON.stringify(e)===JSON.stringify(t);function uo(e,t,n={}){let r={},i=t.titre.trim();return i!==e.titre&&(r.titre=i),t.description!==e.description&&(r.description=t.description),t.projet!==e.projet&&(r.projet=t.projet),t.statut!==e.statut&&(r.statut=t.statut),lo(t.assignes,e.assignes)||(r.assignes=t.assignes),t.groupe!==e.groupe&&(r.groupe=t.groupe),t.priorite!==e.priorite&&(r.priorite=t.priorite),lo(so(t),e.echeance)||(r.echeance=so(t)),lo(t.etiquettes,e.etiquettes)||(r.etiquettes=t.etiquettes),t.statut===`en_attente`&&!lo(co(t),e.attente)&&(r.attente=co(t)),t.picto!==e.picto&&(r.picto=t.picto),!n.sansNature&&t.natureTouchee&&(t.nature!==e.nature||e.statut===`idee`&&t.statut!==`idee`)&&(r.nature=t.nature),r}function fo(e,t){return Object.keys(e).some(n=>JSON.stringify(e[n])!==JSON.stringify(t[n]))}function po(e){let t={titre:e.titre.trim(),projet:e.projet,statut:e.statut};return e.description&&(t.description=e.description),e.assignes.length&&(t.assignes=e.assignes),e.groupe&&(t.groupe=e.groupe),e.priorite!==`normale`&&(t.priorite=e.priorite),e.echeanceDate&&(t.echeance=so(e)),e.etiquettes.length&&(t.etiquettes=e.etiquettes),e.statut===`en_attente`&&(t.attente=co(e)),e.picto&&(t.picto=e.picto),e.natureTouchee&&(t.nature=e.nature),t}function mo(e,t=null){let n=w.fiche.erreurs,r={},i=e.titre.trim();return i?i.length>200&&(r.titre=n.tropLong(200)):r.titre=n.titreVide,e.statut===`en_attente`&&(e.motif.trim()?e.motif.trim().length>200&&(r.motif=n.tropLong(200)):r.motif=n.motifVide),e.echeanceHeure&&!e.echeanceDate&&(r.heure=n.heureSansDate),e.picto!==null&&e.picto!==t&&!er(e.picto)&&(r.picto=n.picto),e.etiquettes.length>20?r.etiquettes=n.tropEtiquettes(20):e.etiquettes.some(e=>e.length>50)&&(r.etiquettes=n.etiquetteLongue(50)),e.description.length>1e4&&(r.description=n.tropLong($a)),e.projet||(r.projet=n.projetVide),r}function ho(e){let t=mo(e),n={};for(let e of[`titre`,`projet`,`picto`])t[e]&&(n[e]=t[e]);return n}var go={titre:`titre`,description:`description`,projet:`projet`,statut:`colonne`,assignes:`assignes`,groupe:`assignes`,priorite:`priorite`,echeance:`echeance`,"echeance.date":`echeance`,"echeance.heure":`heure`,etiquettes:`etiquettes`,attente:`motif`,"attente.motif":`motif`,"attente.relance_le":`relance`,picto:`picto`,nature:`nature`},_o=/* @__PURE__ */ new Set([`unauthorized`,`conflict`,`limite_en_cours`,`not_found`]);function vo(e){let t=E(e);if(t===3)return{champs:{},global:{titre:w.erreurs.connexionPerdue,texte:w.fiche.connexionPerdue}};let n=Pt(e)??w.erreurs.inattendue,r={},i=!1;if(!_o.has(String(t)))for(let t of jt(e)){let e=go[t.replace(/\[\d+\]/g,``)];e?r[e]??=n:i=!0}return{champs:r,global:!Object.keys(r).length||i?Ft(e,!1):null}}var yo=[`titre`,`colonne`,`motif`,`relance`,`assignes`,`projet`,`echeance`,`heure`,`priorite`,`nature`,`picto`,`description`,`etiquettes`];function bo(e){let t=/* @__PURE__ */ new Set;for(let n of e.tickets.values())for(let e of n.etiquettes)t.add(e);return[...t].sort((e,t)=>e.localeCompare(t,Ct()))}function xo(e,t){let n=[...e];for(let e of t.split(`,`)){let t=e.trim();t&&!n.includes(t)&&n.push(t)}return n}var So=[`une_fois`,`jour`,`semaine`,`mois`],Co=[`dates_fixes`,`apres_fin`],wo=[`tour_de_role`,`ensemble`,`premier`],To=[`le_jour_meme`,`des_que_faite`],Eo=[`garder`,`retirer`],Do=[`jamais`,`le`,`apres`],Oo=[`MO`,`TU`,`WE`,`TH`,`FR`,`SA`,`SU`],ko={jour:`DAILY`,semaine:`WEEKLY`,mois:`MONTHLY`};function Ao(e){return(Vt(e).getDay()+6)%7}function jo(e,t=`une_fois`){let n=e?Vt(e).getDate():1;return{frequence:t,base:`dates_fixes`,apparition:`le_jour_meme`,intervalle:1,jours:e?[Ao(e)]:[0],jourMois:Math.min(n,28),debut:e,heure:``,heureApparition:``,siDepassee:`garder`,mode:`tour_de_role`,membres:[],groupe:null,fin:`jamais`,finDate:``,finNombre:10}}function Mo(e,t,n){if(e.frequence===`une_fois`&&t!==`une_fois`&&n){let r=[...n.assignes],i=n.groupe,a=!r.length&&i?`premier`:e.mode;return{...e,frequence:t,intervalle:1,membres:r,groupe:i??e.groupe,mode:a}}return{...e,frequence:t,intervalle:t===e.frequence?e.intervalle:1}}function No(e){if(e.frequence===`une_fois`)return``;let t=[`FREQ=${ko[e.frequence]}`];return e.intervalle>1&&t.push(`INTERVAL=${e.intervalle}`),e.base===`dates_fixes`&&(e.frequence===`semaine`&&e.jours.length&&t.push(`BYDAY=${[...e.jours].sort((e,t)=>e-t).map(e=>Oo[e]).join(`,`)}`),e.frequence===`mois`&&t.push(`BYMONTHDAY=${e.jourMois}`)),t.join(`;`)}function Po(e){let t=/* @__PURE__ */ new Map;for(let n of e.split(`;`)){let[e,r]=n.split(`=`);e&&r!==void 0&&t.set(e.trim().toUpperCase(),r.trim().toUpperCase())}let n=t.get(`FREQ`);return{frequence:n===`DAILY`?`jour`:n===`MONTHLY`?`mois`:`semaine`,intervalle:Number(t.get(`INTERVAL`)??`1`)||1,jours:(t.get(`BYDAY`)??``).split(`,`).map(e=>Oo.indexOf(e)).filter(e=>e>=0).sort((e,t)=>e-t),jourMois:Number((t.get(`BYMONTHDAY`)??``).split(`,`)[0])||1}}function Fo(e){let t=Po(e.regle),n=t.jours.length?t.jours:[Ao(e.debut)];return{...t,jours:n,jourMois:t.frequence===`mois`&&e.base===`dates_fixes`?t.jourMois:Math.min(Vt(e.debut).getDate(),28),base:e.base,apparition:e.apparition??`le_jour_meme`,debut:e.debut,heure:e.modele.heure??``,heureApparition:e.heure_apparition??``,siDepassee:ms(e),mode:e.qui.mode,membres:[...e.qui.membres],groupe:e.modele.groupe,fin:e.fin.type,finDate:e.fin.date??``,finNombre:e.fin.nombre??10}}function Io(e,t){let n=Po(e);return No({...jo(``),...n,base:t})}function Lo(e){return{mode:e.mode,membres:e.mode===`premier`?[]:[...e.membres]}}function Ro(e){return e.fin===`le`?{type:`le`,date:e.finDate}:e.fin===`apres`?{type:`apres`,nombre:e.finNombre}:{type:`jamais`}}var zo=Ro;function Bo(e){return{fin:e.fin.type,finDate:e.fin.date??``,finNombre:e.fin.nombre??10}}function Vo(e,t){return JSON.stringify(Ro(t))!==JSON.stringify(Ro(Bo(e)))}function Ho(e){let t=w.recurrence.erreurs;if(e.fin===`le`&&!e.finDate)return t.finDate;if(e.fin===`apres`&&(!Number.isInteger(e.finNombre)||e.finNombre<1||e.finNombre>999))return t.finNombre}function Uo(e,t){return t.base!==e.base||No(t)!==Io(e.regle,e.base)}function Wo(e,t){return Uo(e,t)||JSON.stringify(Lo(t))!==JSON.stringify({mode:e.qui.mode,membres:e.qui.mode===`premier`?[]:e.qui.membres})||t.mode===`premier`&&t.groupe!==e.modele.groupe}function Go(e,t){let n=e.modele,r=no(t,`a_faire`,n.projet);return{...r,titre:n.titre,description:n.description,priorite:n.priorite,etiquettes:[...n.etiquettes],picto:n.picto,nature:n.nature??r.nature,natureTouchee:n.nature!==null}}function Ko(e,t){return{titre:e.titre.trim(),projet:e.projet,description:e.description,priorite:e.priorite,etiquettes:[...e.etiquettes],groupe:t.mode===`premier`?t.groupe:null,heure:t.heure||null,picto:e.picto,nature:e.natureTouchee?e.nature:null}}function qo(e,t,n,r){let i=n.titre.trim();return{titre:i===t.titre?e.titre:i,projet:n.projet===t.projet?e.projet:n.projet,description:n.description===t.description?e.description:n.description,priorite:n.priorite===t.priorite?e.priorite:n.priorite,etiquettes:((e,t)=>JSON.stringify(e)!==JSON.stringify(t))(n.etiquettes,t.etiquettes)?[...n.etiquettes]:[...e.etiquettes],groupe:r.mode===`premier`?r.groupe:null,heure:r.heure||null,picto:n.picto===t.picto?e.picto:n.picto,nature:n.nature===t.nature?e.nature:n.nature}}function Jo(e){return e.apparition===`le_jour_meme`&&e.heureApparition?e.heureApparition:null}function Yo(e,t){let n={regle:No(e),base:e.base,apparition:e.apparition,qui:Lo(e),modele:t};e.debut&&(n.debut=e.debut),e.fin!==`jamais`&&(n.fin=zo(e));let r=Jo(e);return r&&(n.heure_apparition=r),e.siDepassee!==`garder`&&(n.si_depassee=e.siDepassee),n}function Xo(e,t,n){let r={},i=No(t);t.base!==e.base&&(r.base=t.base),t.apparition!==(e.apparition??`le_jour_meme`)&&(r.apparition=t.apparition);let a=Jo(t);a!==(e.heure_apparition??null)&&(r.heure_apparition=a),t.siDepassee!==ms(e)&&(r.si_depassee=t.siDepassee),(t.base!==e.base||i!==Io(e.regle,e.base))&&(r.regle=i);let o=Lo(t);JSON.stringify(o)!==JSON.stringify({mode:e.qui.mode,membres:e.qui.mode===`premier`?[]:e.qui.membres})&&(r.qui=o);let s=zo(t),c=zo({...t,fin:e.fin.type,finDate:e.fin.date??``,finNombre:e.fin.nombre??0});JSON.stringify(s)!==JSON.stringify(c)&&(r.fin=s);let l=e=>JSON.stringify([e.titre,e.projet,e.description,e.priorite,e.etiquettes,e.groupe,e.heure,e.picto,e.nature]);return l(n)!==l(e.modele)&&(r.modele=n),r}function Zo(e,t,n=3,r=!1,i=!1){let a={regle:No(e),base:e.base,qui:Lo(e),nombre:n};t?(a.recurrence_id=t,r&&(a.recalculer=!0),i&&(a.si_depassee=`retirer`)):e.debut&&(a.debut=e.debut),e.fin!==`jamais`&&(a.fin=zo(e)),e.heure&&(a.heure=e.heure);let o=Jo(e);return o&&(a.heure_apparition=o),e.mode===`premier`&&e.groupe&&(a.groupe=e.groupe),a}function Qo(e,t=!1){let n=w.recurrence.erreurs,r={};if(e.frequence===`une_fois`)return r;(!Number.isInteger(e.intervalle)||e.intervalle<1||e.intervalle>99)&&(r.rythme=n.intervalle),e.frequence===`semaine`&&e.base===`dates_fixes`&&!e.jours.length&&(r.jours=n.jours),t&&!e.debut&&(r.debut=n.debut),e.mode===`premier`?e.groupe||(r.qui=n.groupe):e.membres.length||(r.qui=n.membres);let i=Ho(e);i&&(r.fin=i);let a=Jo(e);return a&&e.heure&&e.heure<a&&(r.heureApparition=n.heureApparition),r}var $o={regle:`rythme`,base:`rythme`,debut:`debut`,qui:`qui`,"qui.mode":`qui`,"qui.membres":`qui`,"modele.groupe":`qui`,groupe:`qui`,fin:`fin`,"fin.type":`fin`,"fin.date":`fin`,"fin.nombre":`fin`,"modele.heure":`heure`,heure:`heure`,heure_apparition:`heureApparition`,si_depassee:`siDepassee`},es=/* @__PURE__ */ new Set([`unauthorized`,`conflict`,`limite_en_cours`,`not_found`]);function ts(e){let t=E(e);if(t===3)return{repeter:{},fiche:{},global:{titre:w.erreurs.connexionPerdue,texte:w.fiche.connexionPerdue}};let n=Pt(e)??w.erreurs.inattendue,r={},i={},a=!1;if(!es.has(String(t)))for(let t of jt(e)){let e=t.replace(/\[\d+\]/g,``),o=$o[e],s=e.startsWith(`modele.`)?go[e.slice(7)]:void 0;o?r[o]??=n:s?i[s]??=n:a=!0}return{repeter:r,fiche:i,global:!Object.keys(r).length&&!Object.keys(i).length||a?Ft(e,!1):null}}var ns=()=>Gt(`fin`,{day:`numeric`,month:`short`,year:`numeric`}),rs=()=>Gt(`puce`,{weekday:`short`,day:`numeric`,month:`short`});function is(e){return w.grammaire.enumerer(e)}function as(e,t){let n=e.membres.get(t);return n?n.archive?w.archives.mention(n.prenom):n.prenom:t}function os(e){let[t,n]=e.split(`:`).map(Number);return w.recurrence.heureEnClair(t??0,n??0)}function ss(e){return rs().format(Vt(e))}function cs(e,t){return t?w.temps.aHeure(ss(e),t):ss(e)}function ls(e,t){let n=w.recurrence;if(e.frequence===`une_fois`)return``;let r=e.intervalle,i;i=e.base===`apres_fin`?n.apresFinie(r,e.frequence):e.frequence===`jour`?n.tousLesJours(r):e.frequence===`semaine`?n.rythmeSemaine(r,[...e.jours].sort((e,t)=>e-t).map(e=>n.joursLongs[e]??``)):n.rythmeMois(r,e.jourMois);let a=e.heure?n.avant(os(e.heure)):``,o=``;if(e.mode===`premier`)e.groupe&&(o=n.resumePremier(t.groupes.get(e.groupe)?.nom??e.groupe));else if(e.membres.length){let r=e.membres.map(e=>as(t,e));o=e.mode===`tour_de_role`?n.resumeTour(r.join(`, `)):n.resumeEnsemble(is(r))}let s=``;e.fin===`le`&&e.finDate&&(s=n.jusquau(ns().format(Vt(e.finDate)))),e.fin===`apres`&&(s=n.nFois(e.finNombre));let c=Jo(e),l=c?n.resumeApparitionA(os(c)):n.resumeApparition[e.apparition],u=e.siDepassee===`retirer`?n.resumeRetirer:``;return`${i}${a}${o}${s}${l}${u}`}function us(e,t){return ls(Fo(e),t)}function ds(e,t){return e.assignes.length?is(e.assignes.map(e=>as(t,e))):e.groupe?w.recurrence.premierQuiLaPrend:``}function fs(e,t,n,r){let i=ds(e,t),a=cs(e.date,r),o=i?`${a}, ${i}`:a;return n===`le_jour_meme`?`${o} ${w.recurrence.apparaitCeJourLa}`:o}function ps(e){return e.apparition??`le_jour_meme`}function ms(e){return e.si_depassee??`garder`}function hs(e,t,n){if(!e.active||ms(e)===`retirer`||!n)return null;let r=xs(e,t);return!r?.echeance||r.echeance.date>=n||r.sursis_le&&r.sursis_le>=n?null:r}function gs(e){return ps(e)===`le_jour_meme`?e.heure_apparition??null:null}function _s(e){return!!(e.active&&e.attendue_le)}function vs(e,t,n,r){let i=n?.prochaines[0];if(!e.active||!i)return null;let a=n.carte_ouverte===t.id,o=!!i.attendue&&t.occurrence===e.derniere_occurrence;if(!a&&!o)return null;let s=w.recurrence,c=s.prochaine(cs(i.date,gs(e)),ds(i,r));return ps(e)===`le_jour_meme`?`${c} ${s.apparaitCeJourLa}`:c}function ys(e,t,n){let r=[...e],i=r.indexOf(t),a=i+n;return i<0||a<0||a>=r.length||([r[i],r[a]]=[r[a],r[i]]),r}function bs(e,t){return e.includes(t)?e.filter(e=>e!==t):[...e,t]}function xs(e,t){for(let n of t.tickets.values())if(n.recurrence_id===e.id&&n.occurrence===e.derniere_occurrence&&n.statut!==`fait`)return n}function Ss(e){return e.verification?.etat===`a_verifier`&&e.statut===`fait`&&!e.archive_le}function Cs(e){return e.verification?.etat===`refusee`&&e.statut!==`fait`}function ws(e){let t=e=>e.verification?.etat===`a_verifier`?e.verification.depuis:``;return[...e].filter(Ss).sort((e,n)=>t(e)<t(n)?1:t(e)>t(n)||e.id<n.id?-1:1)}function Ts(e,t){return!Ss(e)||e.verification?.etat!==`a_verifier`?[]:e.verification.enfants.map(e=>t.membres.get(e)).filter(e=>!!e)}function Es(e,t){let n=0;for(let r of e)Ss(r)&&r.verification?.etat===`a_verifier`&&r.verification.enfants.includes(t)&&(n+=1);return n}function Ds(e,t){return!Ss(e)||e.verification?.etat!==`a_verifier`?!1:t===null||e.verification.enfants.includes(t)}function Os(e,t){if(!Cs(e)||e.verification?.etat!==`refusee`)return null;let n=e.verification;return{mot:n.mot??``,parent:n.par?t.membres.get(n.par):void 0}}function ks(e,t){if(e.verification?.etat!==`a_verifier`)return[];let n=new Set(e.verification.enfants);return e.assignes.filter(e=>!n.has(e)).map(e=>t.membres.get(e)).filter(e=>e?.role===`enfant`)}function As(e,t){let n=new Date(e);if(Number.isNaN(n.getTime()))return``;let r=w.verification,i=Math.floor((t.getTime()-n.getTime())/6e4);return i<1?r.aLInstant:i<60?r.ilYA(i):w.temps.aHeure(Qt(zt(n),t),Bt(n))}var js=g`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;D(`kf-repeter`,class extends k{static properties={ctx:{attribute:!1},brouillon:{attribute:!1},situation:{type:String},erreurs:{attribute:!1},desactive:{type:String},recurrenceId:{type:String},proposerRecalcul:{type:Boolean},recalculer:{type:Boolean},recalculerProchaine:{type:Boolean},recalculDate:{type:Boolean},attendueLe:{type:String},retardLe:{type:String},apercuRetrait:{type:Boolean},aujourdhui:{type:String},_apercu:{state:!0},_calcul:{state:!0},_erreursApercu:{state:!0}};apercu=()=>Promise.reject(/* @__PURE__ */ Error(`aperçu indisponible`));surChanger=()=>void 0;surRecalculer=()=>void 0;_numero=0;_cle=null;_minuterie=null;constructor(){super(),this.situation=`creation`,this.erreurs={},this.desactive=null,this.recurrenceId=null,this.proposerRecalcul=!1,this.recalculer=!1,this.recalculerProchaine=!1,this.recalculDate=!1,this.attendueLe=null,this.retardLe=null,this.apercuRetrait=!1,this.aujourdhui=``,this._apercu=null,this._calcul=!1,this._erreursApercu={}}disconnectedCallback(){super.disconnectedCallback(),this._annuler(),this._numero+=1,this._cle=null}updated(e){(e.has(`brouillon`)||e.has(`recalculer`)||e.has(`proposerRecalcul`)||e.has(`retardLe`))&&this._planifier()}_retirerLe(){let e=this.proposerRecalcul&&this.recalculer&&this.recalculDate;return this.situation===`edition`&&this.brouillon.siDepassee===`retirer`&&!e?this.retardLe:null}_apercuDepuisRetrait(){return this.apercuRetrait&&this.brouillon.base===`apres_fin`&&this._retirerLe()!==null}_annuler(){this._minuterie!==null&&clearTimeout(this._minuterie),this._minuterie=null}_planifier(){this._annuler();let e=this.brouillon;if(!e||e.frequence===`une_fois`){this._cle=null,this._numero+=1,this._apercu=null,this._calcul=!1;return}if(Object.keys(this._locales()).length){this._cle=null,this._numero+=1,this._apercu=null,this._calcul=!1,this._erreursApercu={};return}let t=this.situation===`edition`&&this.proposerRecalcul&&this.recalculer,n=Zo(e,this.recurrenceId,3,t,this._apercuDepuisRetrait()),r=JSON.stringify(n);r!==this._cle&&(this._minuterie=setTimeout(()=>{this._minuterie=null,this._lire(n,r)},300))}async _lire(e,t){let n=++this._numero;this._cle=t,this._calcul=!0;try{let t=await this.apercu(e);if(n!==this._numero||!this.isConnected)return;this._apercu=t,this._erreursApercu={}}catch(e){if(n!==this._numero||!this.isConnected)return;this._cle=null,this._apercu=null;let{repeter:t}=ts(e);this._erreursApercu=Object.keys(t).length?t:{rythme:w.erreurs.inattendue}}finally{n===this._numero&&(this._calcul=!1)}}_locales(){return Qo(this.brouillon,this.situation!==`edition`)}_maj(e){let t={...this.brouillon,...e};this.brouillon=t,this.surChanger(t)}_erreur(e){let t=this.erreurs[e]??this._erreursApercu[e];return t?g`<span class="erreur-champ" id="kf-repeter-erreur-${e}">${t}</span>`:y}_invalide(e){let t=this.erreurs[e]??this._erreursApercu[e];return{invalide:t?`true`:`false`,decrit:t?`kf-repeter-erreur-${e}`:void 0}}_segment(e,t,n,r,i,a,o={}){let s=o.partie?this._invalide(o.partie):{invalide:`false`,decrit:void 0};return g`<div class="champ-fiche">
      <span id=${e} class="etiquette-champ">${t}</span>
      <div
        class="segment-fiche ${o.classe??``}"
        role="radiogroup"
        aria-labelledby=${e}
        aria-invalid=${s.invalide}
        aria-describedby=${s.decrit??y}
      >
        ${n.map((e,t)=>g`<button
            type="button"
            role="radio"
            data-valeur=${e}
            data-champ=${t===0&&o.partie?`repeter-${o.partie}`:y}
            aria-checked=${e===r?`true`:`false`}
            ?disabled=${o.desactive?.(e)??!1}
            @click=${()=>a(e)}
          >
            ${i(e)}
          </button>`)}
      </div>
    </div>`}_frequences(){let e=w.recurrence,t=this.brouillon;return g`${this._segment(`kf-fiche-lbl-repeter`,g`${js} ${w.fiche.repeter}`,So,t.frequence,t=>e.frequences[t],e=>this._maj({frequence:e,intervalle:e===this.brouillon.frequence?this.brouillon.intervalle:1}),{classe:`frequences`,desactive:e=>this.desactive!==null||this.situation===`edition`&&e===`une_fois`})}
      ${this.desactive?g`<span class="aide">${this.desactive}</span>`:y}`}_bases(){let e=w.recurrence,t=this.brouillon;return g`<div class="champ-fiche">
      <span id="kf-repeter-lbl-base" class="etiquette-champ">${e.elleRevient}</span>
      <div class="choix-bases" role="radiogroup" aria-labelledby="kf-repeter-lbl-base">
        ${Co.map(n=>g`<button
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
    </div>`}_apparitions(){let e=w.recurrence,t=this.brouillon,n=this.situation===`edition`&&this.attendueLe&&t.apparition===`des_que_faite`?e.changementModeAide(ss(this.attendueLe)):null;return g`<div class="champ-fiche">
      <span id="kf-repeter-lbl-apparition" class="etiquette-champ">${e.apparition}</span>
      <div
        class="choix-bases choix-apparitions"
        role="group"
        aria-labelledby="kf-repeter-lbl-apparition"
        aria-describedby=${n?`kf-repeter-aide-apparition`:y}
      >
        ${To.map(n=>g`<button
              type="button"
              role="radio"
              class="choix-base"
              data-valeur=${n}
              aria-checked=${t.apparition===n?`true`:`false`}
              @click=${()=>this._maj({apparition:n})}
            >
              <strong>${e.apparitions[n]}</strong>
              <span class="aide">${e.apparitionsAide[n]}</span>
            </button>
            ${n===`le_jour_meme`&&t.apparition===`le_jour_meme`?this._heureApparition():y}`)}
      </div>
      ${n?g`<span class="aide aide-apparition" id="kf-repeter-aide-apparition">${n}</span>`:y}
    </div>`}_siDepassee(){let e=w.recurrence,t=this.brouillon,n=this._invalide(`siDepassee`),r=this._retirerLe(),i=r?e.disparaitraTout(ss(r)):null,a=[n.decrit,i?`kf-repeter-aide-depassee`:void 0].filter(Boolean).join(` `);return g`<div class="champ-fiche">
      <span id="kf-repeter-lbl-depassee" class="etiquette-champ">${e.siDepassee}</span>
      <div
        class="choix-bases choix-depassee"
        role="radiogroup"
        aria-labelledby="kf-repeter-lbl-depassee"
        aria-invalid=${n.invalide}
        aria-describedby=${a||y}
      >
        ${Eo.map((n,r)=>g`<button
            type="button"
            role="radio"
            class="choix-base"
            data-valeur=${n}
            data-champ=${r===0?`repeter-siDepassee`:y}
            aria-checked=${t.siDepassee===n?`true`:`false`}
            @click=${()=>this._maj({siDepassee:n})}
          >
            <strong>${e.siDepasseeChoix[n]}</strong>
            <span class="aide">${e.siDepasseeAide[n]}</span>
          </button>`)}
      </div>
      ${i?g`<span class="aide aide-depassee" id="kf-repeter-aide-depassee" role="status">${i}</span>`:y}
      ${this._erreur(`siDepassee`)}
    </div>`}_heureApparition(){let e=w.recurrence,t=this.brouillon,n=this._invalide(`heureApparition`);return g`<div class="heure-apparition">
      <label for="kf-repeter-heure-apparition"
        >${e.aPartirDe} <span class="aide">· ${e.aPartirDeAide}</span></label
      >
      <div class="ligne-heure-apparition">
        <input
          id="kf-repeter-heure-apparition"
          data-champ="repeter-heureApparition"
          class="champ court"
          type="time"
          aria-invalid=${n.invalide}
          aria-describedby=${n.decrit??y}
          .value=${N(t.heureApparition)}
          @input=${e=>this._maj({heureApparition:e.target.value})}
        />
        ${t.heureApparition?g`<button
              type="button"
              class="lien vider-heure-apparition"
              aria-label=${e.viderHeureAria}
              @click=${()=>this._viderHeureApparition()}
            >
              ${e.viderHeure}
            </button>`:y}
      </div>
      ${this._erreur(`heureApparition`)}
    </div>`}async _viderHeureApparition(){let e=this.getRootNode().activeElement?.classList.contains(`vider-heure-apparition`)??!1;this._maj({heureApparition:``}),await this.updateComplete,e&&this.querySelector(`#kf-repeter-heure-apparition`)?.focus()}_intervalle(){let e=w.recurrence,t=this.brouillon;if(t.frequence===`une_fois`)return g``;let n=t.frequence,r=this._invalide(`rythme`);return g`<div class="champ-fiche">
      <div class="ligne-intervalle" role="group" aria-label=${e.intervalle} aria-invalid=${r.invalide}
        aria-describedby=${r.decrit??y}>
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
    </div>`}_jours(){let e=w.recurrence,t=this.brouillon,n=this._invalide(`jours`);return g`<div class="champ-fiche">
      <span id="kf-repeter-lbl-jours" class="etiquette-champ">${e.jours}</span>
      <div
        class="jours-semaine"
        role="group"
        aria-labelledby="kf-repeter-lbl-jours"
        aria-invalid=${n.invalide}
        aria-describedby=${n.decrit??y}
      >
        ${e.joursCourts.map((n,r)=>{let i=t.jours.includes(r);return g`<button
            type="button"
            class="jour"
            data-jour=${r}
            data-champ=${r===0?`repeter-jours`:y}
            aria-pressed=${i?`true`:`false`}
            aria-label=${e.joursLongs[r]??n}
            @click=${()=>{let e=this.brouillon.jours;this._maj({jours:e.includes(r)?e.filter(e=>e!==r):[...e,r].sort((e,t)=>e-t)})}}
          >
            ${n}
          </button>`})}
      </div>
      ${this._erreur(`jours`)}
    </div>`}_jourDuMois(){let e=w.recurrence,t=this.brouillon,n=[...Array.from({length:28},(e,t)=>t+1),-1];return n.includes(t.jourMois)||n.splice(28,0,t.jourMois),g`<div class="champ-fiche">
      <label for="kf-repeter-jour-mois" class="etiquette-champ">${e.jourDuMois}</label>
      <div class="ligne-intervalle">
        <span>${e.le}</span>
        <select
          id="kf-repeter-jour-mois"
          class="champ court"
          .value=${N(String(t.jourMois))}
          @change=${e=>this._maj({jourMois:Number(e.target.value)})}
        >
          ${n.map(n=>g`<option value=${String(n)} ?selected=${n===t.jourMois}>
              ${n===-1?e.dernierJour:String(n)}
            </option>`)}
        </select>
        <span>${e.duMois}</span>
      </div>
    </div>`}_debutEtHeure(){let e=w.recurrence,t=this.brouillon,n=this._invalide(`debut`),r=this._invalide(`heure`);return g`<div class="rang-fiche deux-egaux">
      ${this.situation===`edition`?y:g`<div class="champ-fiche">
            <label for="kf-repeter-debut">${e.commenceLe}</label>
            <input
              id="kf-repeter-debut"
              data-champ="repeter-debut"
              class="champ"
              type="date"
              aria-invalid=${n.invalide}
              aria-describedby=${n.decrit??y}
              .value=${N(t.debut)}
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
          aria-describedby=${r.decrit??y}
          .value=${N(t.heure)}
          @input=${e=>this._maj({heure:e.target.value})}
        />
        ${this._erreur(`heure`)}
      </div>
    </div>`}_qui(){let e=w.recurrence,t=this.brouillon,{etat:n}=this.ctx,r=this._invalide(`qui`),i=[...n.membres.values()].filter(e=>!e.archive||t.membres.includes(e.id)),a=[...n.groupes.values()].filter(e=>!e.archive||t.groupe===e.id);return g`${this._segment(`kf-repeter-lbl-qui`,e.qui,wo,t.mode,t=>e.modes[t],e=>this._maj({mode:e}),{classe:`modes-qui`,partie:`qui`})}
      ${t.mode===`premier`?g`<div
            class="groupe-puces"
            role="group"
            aria-label=${e.groupe}
            aria-invalid=${r.invalide}
            aria-describedby=${r.decrit??y}
          >
            ${a.map(e=>g`<button
                type="button"
                class="puce"
                data-groupe=${e.id}
                aria-pressed=${t.groupe===e.id?`true`:`false`}
                @click=${()=>this._maj({groupe:this.brouillon.groupe===e.id?null:e.id})}
              >
                ${e.archive?w.archives.mention(e.nom):e.nom}
              </button>`)}
          </div>`:g`<div
              class="groupe-puces"
              role="group"
              aria-label=${e.membres}
              aria-invalid=${r.invalide}
              aria-describedby=${r.decrit??y}
            >
              ${i.map(e=>g`<button
                  type="button"
                  class="puce membre"
                  data-membre=${e.id}
                  aria-pressed=${t.membres.includes(e.id)?`true`:`false`}
                  @click=${()=>this._maj({membres:bs(this.brouillon.membres,e.id)})}
                >
                  <kf-avatar .membre=${e} .taille=${24}></kf-avatar>${e.archive?w.archives.mention(e.prenom):e.prenom}
                </button>`)}
            </div>
            ${t.mode===`tour_de_role`&&t.membres.length>1?this._ordre():y}`}
      ${this._erreur(`qui`)}`}_ordre(){let e=w.recurrence,t=this.brouillon,{etat:n}=this.ctx;return g`<div class="ordre">
      <span class="aide" id="kf-repeter-lbl-ordre">${e.ordre}</span>
      <ol class="ordre-rotation" aria-labelledby="kf-repeter-lbl-ordre">
      ${t.membres.map((r,i)=>{let a=n.membres.get(r),o=a?.prenom??r;return g`<li class="rang-rotation" data-membre=${r}>
          <button
            type="button"
            class="bouton-rond petit"
            aria-label=${e.reculer(o)}
            ?disabled=${i===0}
            @click=${()=>this._maj({membres:ys(this.brouillon.membres,r,-1)})}
          >
            ‹
          </button>
          <span class="qui"><kf-avatar .membre=${a} .taille=${22}></kf-avatar>${i+1}. ${o}</span>
          <button
            type="button"
            class="bouton-rond petit"
            aria-label=${e.avancer(o)}
            ?disabled=${i===t.membres.length-1}
            @click=${()=>this._maj({membres:ys(this.brouillon.membres,r,1)})}
          >
            ›
          </button>
        </li>`})}
      </ol>
    </div>`}_fin(){let e=w.recurrence,t=this.brouillon,n=this._invalide(`fin`);return g`${this._segment(`kf-repeter-lbl-fin`,e.sarrete,Do,t.fin,t=>e.fins[t],e=>this._maj({fin:e}),{classe:`fins`,partie:`fin`})}
      ${t.fin===`le`?g`<input
            class="champ court"
            type="date"
            data-champ="repeter-fin"
            aria-label=${e.dateFin}
            min=${t.debut||y}
            aria-invalid=${n.invalide}
            aria-describedby=${n.decrit??y}
            .value=${N(t.finDate)}
            @input=${e=>this._maj({finDate:e.target.value})}
          />`:y}
      ${t.fin===`apres`?g`<div class="ligne-intervalle">
            <input
              class="champ court"
              type="number"
              data-champ="repeter-fin"
              min="1"
              max=${999}
              aria-label=${e.nombreFois}
              aria-invalid=${n.invalide}
              aria-describedby=${n.decrit??y}
              .value=${N(String(t.finNombre))}
              @input=${e=>this._maj({finNombre:Number(e.target.value)})}
            />
            <span>${e.fois}</span>
          </div>`:y}
      ${this._erreur(`fin`)}`}_resume(){let e=w.recurrence,t=this.brouillon,{etat:n}=this.ctx,r=this._locales(),i=Object.values(r)[0],a=this._apercu,o=Jo(t),s=this._apercuDepuisRetrait(),c=t.base===`apres_fin`&&!s&&a?.prochaines.length?this.situation===`edition`?a.prochaines[0]:a.prochaines[1]:void 0;return g`<div class="resume-repeter" aria-live="polite" aria-label=${e.resume}>
      <p class="resume-en-clair">${ls(t,n)}</p>
      ${i?g`<p class="erreur-champ">${i}</p>`:g`<ul class="prochaines ${this._calcul?`calcul`:``}" aria-busy=${this._calcul?`true`:`false`}>
            ${(a?.prochaines??[]).map(e=>{let t=ds(e,n),r=e.assignes.length===1?n.membres.get(e.assignes[0]):void 0;return g`<li class="puce-date" data-date=${e.date}>
                ${r?g`<kf-avatar .membre=${r} .taille=${22}></kf-avatar>`:y}
                <span>${cs(e.date,o)}${t?` · ${t}`:``}</span>
              </li>`})}
            ${a&&!a.prochaines.length?g`<li class="aide">${e.plusAucune}</li>`:y}
          </ul>`}
      ${i?y:this._premiereApparaitra()}
      ${t.base===`dates_fixes`||s?g`<p class="aide ligne-regle">${t.siDepassee===`retirer`?e.ligneRetirer:e.ligneDatesFixes}</p>`:c?g`<p class="aide ligne-regle exemple-apres-fin">${e.exempleApresFin(ss(c.date))}</p>`:y}
    </div>`}_premiereApparaitra(){let e=w.recurrence,t=this._apercu?.prochaines[0];if(this.situation!==`creation`||this.brouillon.apparition!==`le_jour_meme`||!t||!this.aujourdhui||t.date<this.aujourdhui)return y;let n=Jo(this.brouillon);return t.date===this.aujourdhui?!n||n<=Bt(/* @__PURE__ */ new Date)?y:g`<p class="aide premiere-apparaitra">${e.premiereApparaitraAujourdhui(n)}</p>`:g`<p class="aide premiere-apparaitra">${e.premiereApparaitra(cs(t.date,n))}</p>`}render(){let e=this.brouillon;if(!e)return y;let t=w.recurrence,n=e.frequence!==`une_fois`;return g`<div class="repeter ${n?`ouvert`:``}">
      ${this._frequences()}
      ${n?g`<div class="section-repeter">
            ${this._bases()} ${this._intervalle()}
            ${e.frequence===`semaine`&&e.base===`dates_fixes`?this._jours():y}
            ${e.frequence===`mois`&&e.base===`dates_fixes`?this._jourDuMois():y}
            ${this._apparitions()} ${this._siDepassee()} ${this._debutEtHeure()} ${this._qui()} ${this._fin()}
            ${this._resume()}
            ${this.situation===`edition`&&this.proposerRecalcul?g`<label class="case-recalcul">
                  <input
                    type="checkbox"
                    name="recalculer"
                    .checked=${N(this.recalculer)}
                    @change=${e=>this.surRecalculer(e.target.checked)}
                  />
                  <span
                    ><strong>${this.recalculerProchaine?t.recalculerProchaine:t.recalculer}</strong>
                    <span class="aide"
                      >${this.recalculerProchaine?t.recalculerProchaineAide:t.recalculerAide}</span
                    ></span
                  >
                </label>`:y}
            ${this.situation===`edition`?g`<p class="aide mention-partages">${t.mentionPartages}</p>`:y}
          </div>`:y}
    </div>`}});var Ms=/[.,;:!?]+$/,Ns=[{re:/`([^`\n]+)`/,creer:e=>({t:`code`,v:e[1]})},{re:/\[([^\]\n]+)\]\((https:\/\/[^\s)<>"']+)\)/,creer:e=>({t:`lien`,href:e[2],enfants:G(e[1])})},{re:/\*\*([^*\n]+?)\*\*/,creer:e=>({t:`gras`,enfants:G(e[1])})},{re:/\*([^*\n]+)\*/,creer:e=>({t:`italique`,enfants:G(e[1])})},{re:/(?<![\p{L}\p{N}_])_([^_\n]+)_(?![\p{L}\p{N}_])/u,creer:e=>({t:`italique`,enfants:G(e[1])})},{re:/https:\/\/[^\s<>"'()]+/,creer:e=>({t:`lien`,href:e[0],enfants:[{t:`texte`,v:e[0]}]})}];function Ps(e){return e?[{t:`texte`,v:e}]:[]}function G(e){let t=null;for(let n of Ns){let r=n.re.exec(e);if(!r)continue;let i=r[0].length,a=n.creer(r);if(a.t===`lien`&&a.enfants.length===1&&a.enfants[0].t===`texte`&&a.href===r[0]){let e=r[0].replace(Ms,``);i=e.length,a={t:`lien`,href:e,enfants:[{t:`texte`,v:e}]}}(!t||r.index<t.index)&&(t={index:r.index,fin:r.index+i,noeud:a})}return t?[...Ps(e.slice(0,t.index)),t.noeud,...G(e.slice(t.fin))]:Ps(e)}var Fs=/^(#{1,3})\s+(.*)$/,Is=/^\s*[-*]\s+(.*)$/,Ls=/^\s*\d{1,3}[.)]\s+(.*)$/,Rs=/^\[([ xX])\]\s+(.*)$/;function zs(e){let t=[],n=[],r=null,i=()=>{if(!n.length)return;let e=[];n.forEach((t,n)=>{n>0&&e.push({t:`saut`}),e.push(...G(t))}),t.push({t:`paragraphe`,enfants:e}),n=[]},a=()=>{r&&t.push({t:`liste`,...r}),r=null};for(let o of e.replace(/\r\n?/g,`
`).split(`
`)){let e=o.trimEnd();if(!e.trim()){i(),a();continue}let s=Fs.exec(e);if(s){i(),a(),t.push({t:`titre`,niveau:s[1].length,enfants:G(s[2])});continue}let c=Is.exec(e),l=c?null:Ls.exec(e);if(c||l){i();let e=!!l;r&&r.ordonnee!==e&&a(),r||={ordonnee:e,elements:[]};let t=(c??l)?.[1]??``,n=e?null:Rs.exec(t);r.elements.push(n?{coche:n[1]!==` `,enfants:G(n[2])}:{coche:null,enfants:G(t)})}else a(),n.push(e)}return i(),a(),t}function Bs(e){return g`${e.map(e=>{switch(e.t){case`texte`:return e.v;case`saut`:return g`<br />`;case`gras`:return g`<strong>${Bs(e.enfants)}</strong>`;case`italique`:return g`<em>${Bs(e.enfants)}</em>`;case`code`:return g`<code>${e.v}</code>`;case`lien`:return g`<a href=${e.href} target="_blank" rel="noopener noreferrer">${Bs(e.enfants)}</a>`}})}`}function Vs(e){switch(e.t){case`paragraphe`:return g`<p>${Bs(e.enfants)}</p>`;case`titre`:return g`<p class="md-titre md-titre-${e.niveau}"><strong>${Bs(e.enfants)}</strong></p>`;case`liste`:{let t=e.elements.map(e=>g`<li class=${e.coche===null?``:`case`}>
          ${e.coche===null?y:g`<span class="md-case" role="img" aria-label=${e.coche?w.markdown.coche:w.markdown.nonCoche}
                >${e.coche?`☑`:`☐`}</span
              >`}${Bs(e.enfants)}
        </li>`);return e.ordonnee?g`<ol>${t}</ol>`:g`<ul>${t}</ul>`}}}D(`kf-markdown`,class extends k{static properties={texte:{type:String}};constructor(){super(),this.texte=``}render(){return g`<div class="markdown">${zs(this.texte??``).map(Vs)}</div>`}});var Hs=3e3,Us=[`obligatoire`,`coup_de_main`],Ws=[`basse`,`normale`,`haute`],Gs=g`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path>
</svg>`;D(`kf-fiche`,class extends k{static properties={ctx:{attribute:!1},demande:{attribute:!1},ticket:{attribute:!1},simplifie:{type:Boolean},aujourdhui:{type:String},ouvrirIcones:{type:Boolean},_brouillon:{state:!0},_erreurs:{state:!0},_global:{state:!0},_envoi:{state:!0},_confirmation:{state:!0},_conflit:{state:!0},_onglet:{state:!0},_saisieEtiquette:{state:!0},_texteSauve:{state:!0},_succes:{state:!0},_choixIdee:{state:!0},_regle:{state:!0},_erreursRepeter:{state:!0},_recalculer:{state:!0},_apercuRegle:{state:!0}};api=null;surEnregistrerModele=null;surFermer=()=>void 0;_origine=null;_initial=null;_regleOrigine=null;_regleInitiale=null;_minuterieSucces=null;constructor(){super(),this.ticket=void 0,this.simplifie=!1,this.aujourdhui=``,this.ouvrirIcones=!1,this._brouillon=null,this._erreurs={},this._global=null,this._envoi=!1,this._confirmation=null,this._conflit=null,this._onglet=`ecrire`,this._saisieEtiquette=``,this._texteSauve=null,this._succes=null,this._choixIdee=`idee`,this._regle=null,this._erreursRepeter={},this._recalculer=!1,this._apercuRegle=null}set confirmationInitiale(e){this._confirmation=e}disconnectedCallback(){super.disconnectedCallback(),this._minuterieSucces!==null&&clearTimeout(this._minuterieSucces),this._minuterieSucces=null}_fermerApresEnvoi(){this.isConnected&&this.surFermer()}willUpdate(){if(!this._brouillon){let e=this.demande;if(e.mode===`edition`&&this.ticket)this._origine=this.ticket,this._brouillon=ro(this.ticket,this.ctx.etat),this._initial=this._brouillon,this._initialiserRegle();else if(e.mode===`creation`){this._brouillon=no(this.ctx.etat,e.statut,e.projet),this._initial=this._brouillon,this._initialiserRegle();let t=this.ctx.etat.reglages;this._choixIdee=t.enfants_creent_directement&&(e.statut===`a_faire`||!t.boite_a_idees)?`moi`:`idee`}else if(e.mode===`regle`){let t=this.ctx.etat.recurrences.get(e.recurrenceId);t&&this._ouvrirRegle(t)}}let e=this._origine;e&&this.ticket&&!this._envoi&&this.ticket.version>e.version&&this._conflit===null&&(this._conflit=`ailleurs`);let t=this._regleOrigine,n=this.demande.mode===`regle`?this._regleEditee:void 0;t&&n&&!this._envoi&&n.version>t.version&&this._conflit===null&&(this._conflit=`ailleurs`)}firstUpdated(){P(this.querySelector(`dialog`)),this.querySelector(`input[name=titre]`)?.focus(),this._regleOrigine&&this._lireApercuRegle()}get _regleEditee(){let e=this.demande,t=e.mode===`regle`?e.recurrenceId:this._origine?.recurrence_id;return t?this.ctx.etat.recurrences.get(t):void 0}get _situation(){return this.demande.mode===`creation`?`creation`:this._regleOrigine?`edition`:`conversion`}get _repete(){return!!(this._regle&&this._regle.frequence!==`une_fois`&&this._repeterDesactive()===null)}_initialiserRegle(){let e=this._regleEditee;this._regleOrigine=e??null,this._regle=e?Fo(e):jo(this.aujourdhui),this._regleInitiale=this._regle,this._recalculer=!1,this._erreursRepeter={}}_ouvrirRegle(e){this._brouillon=Go(e,this.ctx.etat),this._initial=this._brouillon,this._initialiserRegle()}async _lireApercuRegle(){let e=this._regleOrigine,t=this.api;if(e&&t)try{let n=await t.apercuRecurrence({recurrence_id:e.id,nombre:1});this.isConnected&&(this._apercuRegle=n)}catch{}}_repeterDesactive(){if(this.demande.mode!==`edition`||this._regleOrigine)return null;let e=this._origine?.statut;if(e===`idee`)return w.recurrence.desactiveIdee;if(e===`fait`)return w.recurrence.desactiveFait;let t=this._brouillon?.statut;return t===`fait`?w.recurrence.desactiveColonneFait:t===`idee`?w.recurrence.desactiveColonneIdee:null}_changerRegle(e){let t=this._regle,n=e;t&&t.frequence!==e.frequence&&(n=Mo(t,e.frequence,this._b),this.demande.mode===`creation`&&n.frequence!==`une_fois`&&this._maj({statut:`a_faire`})),this._regle=n,Object.keys(this._erreursRepeter).length&&(this._erreursRepeter={})}_suivanteEnClair(){let e=this._regleEditee,t=this._apercuRegle,n=t?.prochaines[0];return!e?.active||!n||t.carte_ouverte!==this._origine?.id?null:fs(n,this.ctx.etat,void 0,gs(e))}_derniereDeRegleQuiAttend(e){return!!(e&&_s(e)&&this._origine?.occurrence===e.derniere_occurrence)}_echecRegle(e){if(E(e)===`version_conflict`){this._conflit=`refus`,this._global=null;return}let{repeter:t,fiche:n,global:r}=ts(e);this._erreursRepeter=t,this._erreurs=n,this._global=r,this._focusErreur()}get _b(){return this._brouillon}_maj(e){this._brouillon={...this._b,...e};let t=Object.keys(e);if(t.length&&Object.keys(this._erreurs).length){let e={...this._erreurs},n={statut:`colonne`,echeanceDate:`echeance`,echeanceHeure:`heure`,relance:`relance`,groupe:`assignes`};for(let r of t)delete e[n[r]??r];this._erreurs=e}}get _disparu(){return this.demande.mode===`regle`?!this._regleEditee:this.demande.mode===`edition`&&!this.ticket}_fermer=e=>{e?.preventDefault(),this.surFermer()};get _modifie(){if(this._succes||!this._initial||!this._brouillon)return!1;let e=this._regle!==null&&this._regleInitiale!==null&&JSON.stringify(this._regle)!==JSON.stringify(this._regleInitiale);return fo(this._initial,this._brouillon)||e||this._saisieEtiquette.trim()!==``}_fermerSiRienAPerdre(){this._modifie?this._confirmation=`abandonner`:this.surFermer()}_surAnnulation=e=>{e.preventDefault(),this._confirmation?this._confirmation=null:this._fermerSiRienAPerdre()};async _focusErreur(){await this.updateComplete;let e=yo.find(e=>this._erreurs[e]);if(e)this.querySelector(`[data-champ="${e}"]`)?.focus();else{let e=[`rythme`,`jours`,`heureApparition`,`debut`,`heure`,`qui`,`fin`].find(e=>this._erreursRepeter[e]);if(e){await this.querySelector(`kf-repeter`)?.updateComplete,this.querySelector(`[data-champ="repeter-${e}"]`)?.focus();return}this.querySelector(`.erreur-globale`)?.focus()}}_echec(e){if(E(e)===`version_conflict`){this._conflit=`refus`,this._global=null;return}let{champs:t,global:n}=vo(e);this._erreurs=t,this._global=n,this._focusErreur()}async _executer(e){if(!this.api||this._envoi)return!1;this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){return this._echec(e),!1}finally{this._envoi=!1}}async _enregistrer(e){e?.preventDefault();let t=this.api;if(!t||this._disparu)return;let n=this._b,r=this.simplifie?ho(n):mo(n,this._pictoOrigine());if(this._erreurs=r,Object.keys(r).length){this._focusErreur();return}if(this.simplifie){let e=this.ctx.acteur.membreId,r=this._creationDirecte(),i={titre:n.titre.trim(),projet:n.projet,statut:r?`a_faire`:`idee`};if(r&&e&&(i.assignes=[e]),n.picto&&(i.picto=n.picto),await this._executer(()=>t.creer(i))){if(!this.isConnected)return;this._succes=r?w.fiche.ticketCree:w.fiche.ideePartie,this._minuterieSucces=setTimeout(()=>{this._minuterieSucces=null,this._fermerApresEnvoi()},Hs)}return}if(this.demande.mode===`regle`){await this._enregistrerRegle(t);return}if(this._regleOrigine){await this._enregistrerCarteRecurrente(t);return}let i=this._regle;if(i&&this._repete){let e=Qo(i,!0);if(this._erreursRepeter=e,Object.keys(e).length){this._focusErreur();return}}if(this.demande.mode===`creation`){if(i&&this._repete){let e=Yo(i,Ko(n,i));await this._executerRegle(()=>t.creerRecurrence(e))&&this._fermerApresEnvoi();return}await this._executer(()=>t.creer(po(n)))&&this._fermerApresEnvoi();return}let a=this._origine,o=uo(a,n);if(i&&this._repete){let e=a;if(Object.keys(o).length){if(!await this._executer(async()=>{e=await t.modifier(a.id,a.version,o)}))return;this._recalerOrigine(e)}let n={...Yo(i,Ko(this._b,i)),ticket_id:e.id,version:e.version};await this._executerRegle(()=>t.creerRecurrence(n))&&this._fermerApresEnvoi()}else Object.keys(o).length?await this._executer(()=>t.modifier(a.id,a.version,o))&&this._fermerApresEnvoi():this.surFermer()}async _enregistrerCarteRecurrente(e){let t=this._regleOrigine,n=this._regle,r=Qo(n,!1);if(this._erreursRepeter=r,Object.keys(r).length){this._focusErreur();return}let i=this._origine,a=this._b,o=uo(i,a),s=Xo(t,n,qo(t.modele,i,a,n));if(this._recalculer&&Wo(t,n)&&Object.keys(s).length&&(s.recalculer_carte_ouverte=!0),!Object.keys(o).length&&!Object.keys(s).length){this.surFermer();return}let c=async()=>{if(!Object.keys(o).length)return!0;let t=i,n=await this._executer(async()=>{t=await e.modifier(i.id,i.version,o)});return n&&this._recalerOrigine(t),n},l=async()=>{if(!Object.keys(s).length)return!0;let n={},r=await this._executerRegle(async()=>{n.resultat=await e.modifierRecurrence(t.id,t.version,s)});return r&&n.resultat&&this._recalerRegle(n.resultat.recurrence),r};if(o.statut===`fait`){delete s.recalculer_carte_ouverte;let n=s.si_depassee===`retirer`&&hs(t,this.ctx.etat,this.aujourdhui);if(n&&delete s.si_depassee,!await l()||!await c())return;if(n){let n=this.ctx.etat.recurrences.get(t.id);n&&this._recalerRegle(n);let{id:r,version:i}=this._regleOrigine;if(!await this._executerRegle(()=>e.modifierRecurrence(r,i,{si_depassee:`retirer`})))return}}else if(!await c()||!await l())return;this._fermerApresEnvoi()}async _enregistrerRegle(e){let t=this._regleOrigine,n=this._regle,r=Qo(n,!1);if(this._erreursRepeter=r,Object.keys(r).length){this._focusErreur();return}let i=Xo(t,n,Ko(this._b,n));Object.keys(i).length?(this._recalculer&&this._proposerRecalcul()&&(i.recalculer_carte_ouverte=!0),await this._executerRegle(()=>e.modifierRecurrence(t.id,t.version,i))&&this._fermerApresEnvoi()):this.surFermer()}_pictoOrigine(){return this.demande.mode===`regle`?this._regleOrigine?.modele.picto??null:this._origine?.picto??null}_proposerRecalcul(){let e=this._regleOrigine,t=this._regle;return!e||!t||!Wo(e,t)?!1:this.demande.mode===`regle`?_s(e):this.ticket?.statut!==`fait`||this._derniereDeRegleQuiAttend(e)}_recalerRegle(e){this._regleOrigine=e,this._regleInitiale=this._regle}_recalerOrigine(e){this._origine=e,this._initial=ro(e,this.ctx.etat),this._conflit===`ailleurs`&&(this._conflit=null)}async _executerRegle(e){if(!this.api||this._envoi)return!1;this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){return this._echecRegle(e),!1}finally{this._envoi=!1}}async _valider(){let e=this.api,t=this._origine;if(!e||!t||this._disparu)return;let n=this._b,r=mo(n,t.picto);this._erreurs=r,Object.keys(r).length?this._focusErreur():await this._executer(async()=>{let r=uo(t,n,{sansNature:!0}),i=t;Object.keys(r).length&&(i=await e.modifier(t.id,t.version,r),this._origine=i,this._conflit===`ailleurs`&&(this._conflit=null)),await e.valider(i,n.natureTouchee?n.nature:void 0)})&&this._fermerApresEnvoi()}async _confirmer(){let e=this.api,t=this._origine,n=this._confirmation;if(!e||!t||!n||n===`abandonner`)return;if(n===`arreter`){await this._activerRegle(!1);return}let r=await this._executer(()=>n===`ecarter`?e.ecarter(t):n===`archiver`?e.archiver(t):e.supprimer(t));this._confirmation=null,r&&this._fermerApresEnvoi()}async _activerRegle(e){let t=this.api,n=this._regleOrigine;if(!t||!n)return;let r=await this._executerRegle(()=>t.activerRecurrence(n.id,n.version,e));this._confirmation=null,r&&this._fermerApresEnvoi()}_recharger(){if(this.demande.mode===`regle`){let e=this._regleEditee;if(!e)return;this._ouvrirRegle(e),this._lireApercuRegle(),this._conflit=null,this._erreurs={},this._global=null;return}let e=this.ticket;if(!e)return;let t=this._b.description,n=this._origine?.description??``;this._texteSauve=t!==n&&t!==e.description?t:null,this._origine=e,this._brouillon=ro(e,this.ctx.etat),this._initial=this._brouillon,this._initialiserRegle(),this._regleOrigine&&this._lireApercuRegle(),this._conflit=null,this._erreurs={},this._global=null}_ajouterEtiquettes(){this._saisieEtiquette.trim()&&(this._maj({etiquettes:xo(this._b.etiquettes,this._saisieEtiquette)}),this._saisieEtiquette=``)}_aria(e){let t=this._erreurs[e];return{invalide:t?`true`:`false`,decrit:t?`kf-fiche-erreur-${e}`:void 0}}_erreur(e){let t=this._erreurs[e];return t?g`<span class="erreur-champ" id="kf-fiche-erreur-${e}">${t}</span>`:y}_pictoGrand(){let e=this._b.picto,t=M(e);return!e||!t?y:g`<span class="picto-grand" role="img" aria-label=${w.fiche.pictoChoisi}
      >${t===`emoji`?e:g`<kf-icone .icone=${e} .repli=${e.slice(4)}></kf-icone>`}</span
    >`}_champTitre(){let e=this._aria(`titre`);return g`<div class="champ-fiche">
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
          aria-describedby=${e.decrit??y}
          .value=${N(this._b.titre)}
          @input=${e=>this._maj({titre:e.target.value})}
        />
      </div>
      ${this._erreur(`titre`)}
    </div>`}_champProjet(e){let{etat:t}=this.ctx,n=this._b,r=[...t.projets.values()].filter(e=>!e.archive||e.id===n.projet),i=this._aria(`projet`);return g`<div class="champ-fiche">
      <label for="kf-fiche-projet">${w.fiche.projet}</label>
      <select
        id="kf-fiche-projet"
        data-champ="projet"
        class="champ"
        ?disabled=${e}
        aria-invalid=${i.invalide}
        aria-describedby=${i.decrit??y}
        .value=${N(n.projet)}
        @change=${e=>{this._brouillon=ao(this._b,e.target.value,t)}}
      >
        ${r.map(e=>g`<option value=${e.id} ?selected=${e.id===n.projet}>
            ${e.nom}${e.archive?` (${w.fiche.archive})`:``}
          </option>`)}
      </select>
      ${this._erreur(`projet`)}
    </div>`}_radios(e,t,n,r,i,a,o,s=!1){let c=this._aria(o);return g`<div class="champ-fiche">
      <span id=${e} class="etiquette-champ">${t}</span>
      <div
        class="segment-fiche"
        role="radiogroup"
        aria-labelledby=${e}
        aria-invalid=${c.invalide}
        aria-describedby=${c.decrit??y}
      >
        ${n.map((e,t)=>g`<button
            type="button"
            role="radio"
            data-valeur=${e}
            data-champ=${t===0?o:y}
            aria-checked=${e===r?`true`:`false`}
            ?disabled=${this._envoi||s}
            @click=${()=>a(e)}
          >
            ${i(e)}
          </button>`)}
      </div>
      ${this._erreur(o)}
    </div>`}_champAttente(){let e=this._b,t=this._aria(`motif`),n=this._aria(`relance`);return g`<div class="rang-fiche">
      <div class="champ-fiche large">
        <label for="kf-fiche-motif">${w.fiche.motif}</label>
        <input
          id="kf-fiche-motif"
          data-champ="motif"
          class="champ"
          maxlength=${200}
          placeholder=${w.fiche.motifExemple}
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??y}
          .value=${N(e.motif)}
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
          min=${this.aujourdhui||y}
          aria-invalid=${n.invalide}
          aria-describedby=${n.decrit??y}
          .value=${N(e.relance)}
          @input=${e=>this._maj({relance:e.target.value})}
        />
        ${this._erreur(`relance`)}
      </div>
    </div>`}_champAssignes(e=w.fiche.assignes){let{etat:t}=this.ctx,n=this._b,r=this._aria(`assignes`);return g`<div class="champ-fiche">
      <span id="kf-fiche-lbl-qui" class="etiquette-champ">${e}</span>
      <div
        class="groupe-puces"
        role="group"
        aria-labelledby="kf-fiche-lbl-qui"
        aria-invalid=${r.invalide}
        aria-describedby=${r.decrit??y}
      >
        ${[...t.membres.values()].filter(e=>!e.archive||n.assignes.includes(e.id)).map((e,t)=>{let r=n.assignes.includes(e.id);return g`<button
            type="button"
            class="puce membre"
            data-membre=${e.id}
            data-champ=${t===0?`assignes`:y}
            aria-pressed=${r?`true`:`false`}
            @click=${()=>this._maj({assignes:this._b.assignes.includes(e.id)?this._b.assignes.filter(t=>t!==e.id):[...this._b.assignes,e.id]})}
          >
            <kf-avatar .membre=${e} .taille=${24}></kf-avatar>${e.archive?w.archives.mention(e.prenom):e.prenom}
          </button>`})}
        <span class="mention ou-groupe">${w.fiche.ouGroupe}</span>
        ${[...t.groupes.values()].filter(e=>!e.archive||n.groupe===e.id).map(e=>{let t=n.groupe===e.id;return g`<button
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
    </div>`}_champEcheance(){let e=this._b,t=this._aria(`echeance`),n=this._aria(`heure`);return g`<div class="champ-fiche">
      <label for="kf-fiche-echeance">${w.fiche.echeance}</label>
      <div class="ligne-echeance">
        <input
          id="kf-fiche-echeance"
          data-champ="echeance"
          class="champ"
          type="date"
          aria-invalid=${t.invalide}
          aria-describedby=${t.decrit??y}
          .value=${N(e.echeanceDate)}
          @input=${e=>{let t=e.target.value;this._maj(t?{echeanceDate:t}:{echeanceDate:``,echeanceHeure:``})}}
        />
        <input
          data-champ="heure"
          class="champ"
          type="time"
          aria-label=${w.fiche.heure}
          ?disabled=${!e.echeanceDate&&!e.echeanceHeure}
          aria-invalid=${n.invalide}
          aria-describedby=${n.decrit??y}
          .value=${N(e.echeanceHeure)}
          @input=${e=>this._maj({echeanceHeure:e.target.value})}
        />
      </div>
      ${this._erreur(`echeance`)} ${this._erreur(`heure`)}
    </div>`}_champNature(){let{etat:e}=this.ctx,t=this._b,n=io(t,e),r=e.projets.get(t.projet),i=this.demande.mode===`edition`&&this._origine?.statut===`idee`,a=this.demande.mode===`creation`?w.fiche.natureProjet(r?.nom??``,w.natures[r?.nature_par_defaut??`coup_de_main`]):i&&!t.natureTouchee?w.fiche.natureIdee:w.fiche.natureTicket;return g`${this._radios(`kf-fiche-lbl-nature`,g`${w.fiche.nature} <span class="aide">· ${w.fiche.natureAide}</span>`,Us,n,e=>e===`coup_de_main`?w.natures.coupDeMainEtoile:w.natures.obligatoire,e=>this._brouillon=oo(this._b,e),`nature`)}
      <span class="aide aide-nature">${a}</span>`}_champDescription(){let e=this._b,t=this._aria(`description`);return g`<div class="champ-fiche">
      <div class="tete-description">
        <label for="kf-fiche-description">${w.fiche.description}</label>
        <div class="onglets-description" role="tablist">
          ${[`ecrire`,`apercu`].map(e=>g`<button
              type="button"
              role="tab"
              aria-selected=${this._onglet===e?`true`:`false`}
              @click=${()=>this._onglet=e}
            >
              ${e===`ecrire`?w.fiche.ecrire:w.fiche.apercu}
            </button>`)}
        </div>
      </div>
      ${this._onglet===`ecrire`?g`<textarea
            id="kf-fiche-description"
            data-champ="description"
            class="champ"
            rows="4"
            maxlength=${$a}
            aria-invalid=${t.invalide}
            aria-describedby=${t.decrit??y}
            .value=${N(e.description)}
            @input=${e=>this._maj({description:e.target.value})}
          ></textarea>`:g`<div class="description apercu-markdown" role="tabpanel">
            ${e.description.trim()?g`<kf-markdown .texte=${e.description}></kf-markdown>`:g`<span class="mention">${w.fiche.apercuVide}</span>`}
          </div>`}
      ${this._texteSauve===null?y:g`<div class="texte-sauve">
            <span class="etiquette-champ">${w.fiche.votreTexte}</span>
            <textarea class="champ" readonly rows="3" .value=${this._texteSauve}></textarea>
          </div>`}
      ${this._erreur(`description`)}
    </div>`}_champEtiquettes(){let e=this._b,t=this._aria(`etiquettes`),n=bo(this.ctx.etat).filter(t=>!e.etiquettes.includes(t));return g`<div class="champ-fiche">
      <label for="kf-fiche-etiquette" class="etiquette-champ">${w.fiche.etiquettes}</label>
      <div class="groupe-puces etiquettes">
        ${e.etiquettes.map(e=>g`<span class="puce-etiquette"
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
          aria-describedby=${t.decrit??y}
          .value=${N(this._saisieEtiquette)}
          @input=${e=>{let t=e.target.value;t.includes(`,`)?(this._saisieEtiquette=t,this._ajouterEtiquettes()):this._saisieEtiquette=t}}
          @keydown=${e=>{e.key===`Enter`&&(e.preventDefault(),this._ajouterEtiquettes())}}
        />
        <datalist id="kf-fiche-suggestions">
          ${n.map(e=>g`<option value=${e}></option>`)}
        </datalist>
        <button type="button" class="bouton petit" @click=${()=>this._ajouterEtiquettes()}>
          ${w.fiche.ajouterEtiquette}
        </button>
      </div>
      ${this._erreur(`etiquettes`)}
    </div>`}_repeter(){let e=this._regle,t=this._regleOrigine,n=this.api,r=!!(t&&_s(t)),i=t?this._carteARetirer(t):null;return g`<kf-repeter
      .ctx=${this.ctx}
      .brouillon=${e}
      .situation=${this._situation}
      .erreurs=${this._erreursRepeter}
      .desactive=${this._repeterDesactive()}
      .recurrenceId=${t?.id??null}
      .proposerRecalcul=${this._proposerRecalcul()}
      .recalculer=${this._recalculer}
      .recalculerProchaine=${r}
      .recalculDate=${!!(t&&!r&&Uo(t,e))}
      .attendueLe=${t&&_s(t)?t.attendue_le??null:null}
      .retardLe=${i?.echeance?.date??null}
      .apercuRetrait=${t?.si_depassee!==void 0}
      .aujourdhui=${this.aujourdhui}
      .apercu=${e=>n?n.apercuRecurrence(e):Promise.reject(/* @__PURE__ */ Error(`api absente`))}
      .surChanger=${e=>this._changerRegle(e)}
      .surRecalculer=${e=>this._recalculer=e}
    ></kf-repeter>`}_carteARetirer(e){let t=hs(e,this.ctx.etat,this.aujourdhui);if(!t||this.demande.mode===`regle`||t.id!==this._origine?.id)return t;let n=this._b;return n.statut===`fait`||!n.echeanceDate||n.echeanceDate>=this.aujourdhui?null:t}_decomptes(){let e=w.recurrence,t=this._apercuRegle,n=[];return t?.nb_faites!==null&&t?.nb_faites!==void 0&&n.push(e.dejaFaite(t.nb_faites)),t?.nb_retirees&&n.push(e.pasFaite(t.nb_retirees)),n}_historiqueRecurrente(e){let t=w.recurrence,{etat:n}=this.ctx,r=this._origine,i=e.cree_par?n.membres.get(e.cree_par)?.prenom??null:null,a=this._apercuRegle,o=[t.historique(i,Xt(e.cree_le)),...this._decomptes()];r.occurrence&&o.push(t.carteNumero(r.occurrence));let s=this._regleEditee??e,c=a?.carte_ouverte===r.id,l=vs(s,r,a,n);return s.active?l?o.push(l):c&&a?.terminee&&o.push(t.derniereFois):o.push(s.terminee_le?t.termineeLe(Xt(s.terminee_le)):t.arretee),g`<p class="historique historique-recurrente">${o.join(` · `)}</p>`}_historique(){let e=this._origine;if(!e)return y;if(this._regleOrigine)return this._historiqueRecurrente(this._regleOrigine);let t=e.cree_par?this.ctx.etat.membres.get(e.cree_par)?.prenom??null:null;return g`<p class="historique">
      ${w.fiche.historique(t,Zt(e.cree_le),Zt(e.maj_le),!!e.cree_par_systeme)}
    </p>`}_bandeauVerification(){let e=this.demande.mode===`edition`?this.ticket:void 0;if(!e)return y;let{etat:t,acteur:n,actif:r,enEnvoi:i,modeEnfants:a}=this.ctx,o=w.verification;if(Ss(e)){let s=Ts(e,t).map(e=>e.prenom),c=n.profil===`parent`&&!a,l=!r||i.has(e.id);return g`<div class="bandeau bandeau-verifier" role="status">
        <span class="texte-bandeau-verifier"
          >${Ea(18)}<strong>${o.fiche.titre}</strong> ${s.length?o.fiche.texte(s):y}</span
        >
        ${c?g`<span class="actions-bandeau-verifier">
              <button
                type="button"
                class="bouton valider-verif"
                ?disabled=${l}
                @click=${()=>this._decider(`valider`)}
              >
                ${H(16)}${o.valider}
              </button>
              <button
                type="button"
                class="bouton pas-encore"
                ?disabled=${l}
                @click=${()=>this._decider(`pas_encore`)}
              >
                ${o.pasEncore}
              </button>
            </span>`:y}
      </div>`}if(Cs(e)&&e.verification?.etat===`refusee`&&e.verification){let n=Os(e,t);return g`<div class="bandeau bandeau-refus" role="note">
        <span><strong>${o.aRefaire}</strong> · ${o.fiche.refuse(n?.parent?.prenom??null)}</span>
        ${n?.mot?g`<span class="mot-fiche">${n.mot}</span>`:y}
      </div>`}return y}_decider(e){let t=this.ticket;t&&(e===`valider`?(this.ctx.action({type:`verifier`,ticketId:t.id,decision:e}),this._modifie||this.surFermer()):(this.surFermer(),this.ctx.action({type:`a-verifier`,ticketId:t.id})))}_bandeaux(){let e=[];if(this._disparu){let t=this.demande.mode===`regle`?w.recurrence.regleDisparue:w.fiche.disparu;e.push(g`<div class="bandeau erreur" role="alert">${t}</div>`)}else this._conflit&&e.push(g`<div class="bandeau alerte conflit-fiche" role="alert">
        <span
          >${this.demande.mode===`regle`?w.recurrence.regleModifieeAilleurs:w.fiche.modifieAilleurs}
          ${this._conflit===`refus`?g`<strong>${w.fiche.nonEnregistre}</strong>`:y}</span
        >
        <button type="button" class="bouton primaire" @click=${()=>this._recharger()}>
          ${w.fiche.recharger}
        </button>
      </div>`);let t=this._bandeauVerification();return t!==y&&e.push(t),this._global&&e.push(g`<div class="bandeau erreur erreur-globale" role="alert" tabindex="-1">
        <strong>${this._global.titre}</strong> ${this._global.texte}
      </div>`),e}_pied(){let e=this._confirmation;if(e){let t=w.fiche.confirmer,n=w.recurrence,r=e===`supprimer`||e===`archiver`?this._suivanteEnClair():null,i=this._regleEditee,a=!!(i&&ps(i)===`le_jour_meme`),o=a?n.confirmerArchiverJourMeme:n.confirmerArchiver,s=a?n.confirmerSupprimerJourMeme:n.confirmerSupprimer,[c,l]=e===`ecarter`?[t.ecarter,t.boutonEcarter]:e===`archiver`?[r?o(r):t.archiver,t.boutonArchiver]:e===`abandonner`?[t.abandonner,t.boutonAbandonner]:e===`arreter`?[n.confirmerArreter,n.boutonArreter]:[r?s(r):t.supprimer,t.boutonSupprimer];return g`<div class="fiche-pied">
        <kf-confirmation-inline
          .texte=${c}
          .libelle=${l}
          .danger=${e===`supprimer`||e===`abandonner`||e===`arreter`}
          .occupe=${this._envoi}
          .surConfirmer=${()=>e===`abandonner`?this.surFermer():void this._confirmer()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation-inline>
      </div>`}let t=this.demande.mode===`edition`&&!this.simplifie,n=t&&this._origine?.statut===`idee`,r=this._envoi||!this.ctx.actif,i=this._disparu;return g`<div class="fiche-pied">
      ${t&&!i?this._piedRecurrence(r):y}
      ${t&&!i?g`<button
              type="button"
              class="bouton texte-erreur"
              ?disabled=${r}
              @click=${()=>this._confirmation=`supprimer`}
            >
              ${w.fiche.supprimer}
            </button>
            ${n?g`<button
                  type="button"
                  class="bouton"
                  ?disabled=${r}
                  @click=${()=>this._confirmation=`ecarter`}
                >
                  ${w.fiche.ecarter}
                </button>`:g`<button
                  type="button"
                  class="bouton"
                  ?disabled=${r}
                  @click=${()=>this._confirmation=`archiver`}
                >
                  ${w.fiche.archiver}
                </button>`}
            ${this.surEnregistrerModele&&this.ticket?g`<button
                  type="button"
                  class="bouton enregistrer-comme-modele"
                  ?disabled=${r}
                  @click=${()=>this.ticket&&this.surEnregistrerModele?.(this.ticket)}
                >
                  ${w.fiche.enregistrerCommeModele}
                </button>`:y}`:y}
      <span class="espace"></span>
      <button type="button" class="bouton annuler" @click=${this._fermer}>
        ${i?w.actions.fermer:w.fiche.annuler}
      </button>
      ${n&&!i?g`<button type="button" class="bouton succes" ?disabled=${r} @click=${()=>void this._valider()}>
            ${w.fiche.valider}
          </button>`:y}
      ${i?y:g`<button type="submit" class="bouton primaire enregistrer" ?disabled=${r}>
            ${this._envoi?w.fiche.envoi:w.fiche.enregistrer}
          </button>`}
    </div>`}_piedRecurrence(e){let t=this._regleEditee;if(!this._regleOrigine||!t)return y;let n=w.recurrence;return t.active?g`<button
        type="button"
        class="bouton texte-erreur arreter-repetition"
        ?disabled=${e}
        @click=${()=>this._confirmation=`arreter`}
      >
        ${js}${n.arreter}
      </button>`:t.terminee_le?g`<span class="mention repetition-terminee"
        >${n.termineeLe(Xt(t.terminee_le))}</span
      >`:g`<button
      type="button"
      class="bouton reprendre-repetition"
      ?disabled=${e}
      @click=${()=>void this._activerRegle(!0)}
    >
      ${js}${n.reprendre}
    </button>`}_champColonne(e){let t=this._b;return g`${this._radios(`kf-fiche-lbl-colonne`,w.fiche.colonne,z,t.statut,e=>g`<span class="pastille" style=${A({background:Gn[e]})}></span
        >${w.colonnes[e]}`,e=>this._maj({statut:e}),`colonne`,e)}${e?g`<span class="aide colonne-fixee">${w.recurrence.colonneFixee}</span>`:y}`}_champPriorite(){return this._radios(`kf-fiche-lbl-priorite`,w.fiche.priorite,Ws,this._b.priorite,e=>w.apercu.priorites[e],e=>this._maj({priorite:e}),`priorite`)}_selecteurPicto(){return g`<kf-selecteur-picto
      .valeur=${this._b.picto}
      .origine=${this._pictoOrigine()}
      .ouvert=${this.ouvrirIcones}
      .erreur=${this._erreurs.picto??``}
      .surChoisir=${e=>this._maj({picto:e})}
    ></kf-selecteur-picto>`}_corpsComplet(){if(this.demande.mode===`regle`)return this._corpsRegle();if(this._regleOrigine)return this._corpsRecurrente();let e=this._b,t=this.demande.mode===`creation`&&this._repete;return g`${this._champTitre()} ${this._champColonne(t)}
    ${e.statut===`en_attente`?this._champAttente():y}
    ${t?y:this._champAssignes()}
    <div class="rang-fiche ${t?``:`trois`}">
      ${this._champProjet(!1)} ${t?y:this._champEcheance()}
      ${this._champPriorite()}
    </div>
    <div class="champ-fiche bloc-nature">${this._champNature()}</div>
    ${this._selecteurPicto()} ${this._repeter()} ${this._champDescription()} ${this._champEtiquettes()}
    ${this.demande.mode===`edition`?this._historique():y}`}_corpsRecurrente(){let e=this._b,t=w.recurrence;return g`${this._champTitre()} ${this._selecteurPicto()}
      <div class="rang-fiche">${this._champProjet(!1)} ${this._champPriorite()}</div>
      <div class="champ-fiche bloc-nature">${this._champNature()}</div>
      ${this._champDescription()} ${this._champEtiquettes()}
      <fieldset class="champ-fiche cette-carte">
        <legend class="etiquette-champ">${t.cetteCarte}</legend>
        ${this._champColonne(!1)} ${e.statut===`en_attente`?this._champAttente():y}
        ${this._champEcheance()} ${this._champAssignes(t.cetteFois)}
      </fieldset>
      ${this._repeter()} ${this._historique()}`}_corpsRegle(){return g`<p class="aide aide-regle">${w.recurrence.aideRegle}</p>
      ${this._champTitre()} ${this._selecteurPicto()}
      <div class="rang-fiche">${this._champProjet(!1)} ${this._champPriorite()}</div>
      <div class="champ-fiche bloc-nature">${this._champNature()}</div>
      ${this._champDescription()} ${this._champEtiquettes()} ${this._repeter()} ${this._historiqueRegle()}`}_historiqueRegle(){let e=this._regleEditee??this._regleOrigine;if(!e)return y;let t=w.recurrence,{etat:n}=this.ctx,r=e.cree_par?n.membres.get(e.cree_par)?.prenom??null:null,i=this._apercuRegle,a=[t.historique(r,Xt(e.cree_le)),...this._decomptes()],o=i?.prochaines[0];if(!e.active)a.push(e.terminee_le?t.termineeLe(Xt(e.terminee_le)):t.arretee);else if(_s(e)){let r=gs(e),i=o?t.prochaine(cs(o.date,r),ds(o,n)):t.prochaine(cs(e.attendue_le,r),``);a.push(`${i} ${t.apparaitCeJourLa}`)}return g`<p class="historique historique-recurrente">${a.join(` · `)}</p>`}_creationDirecte(){let e=this.ctx.etat.reglages;return e.enfants_creent_directement&&(this._choixIdee===`moi`||!e.boite_a_idees)}_corpsSimplifie(){let e=this.ctx.etat.reglages,t=e.enfants_creent_directement&&e.boite_a_idees;return g`${this._champTitre()} ${this._champProjet(!1)}
      <kf-selecteur-picto
        .valeur=${this._b.picto}
        .ouvert=${this.ouvrirIcones}
        .erreur=${this._erreurs.picto??``}
        .surChoisir=${e=>this._maj({picto:e})}
      ></kf-selecteur-picto>
      ${t?g`<div class="champ-fiche">
            <span id="kf-fiche-lbl-choix" class="etiquette-champ">${w.fiche.choixIdee}</span>
            <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-fiche-lbl-choix">
              ${[`idee`,`moi`].map(e=>g`<button
                  type="button"
                  role="radio"
                  data-valeur=${e}
                  aria-checked=${this._choixIdee===e?`true`:`false`}
                  @click=${()=>this._choixIdee=e}
                >
                  ${e===`idee`?w.fiche.cestUneIdee:w.fiche.jeMenOccupe}
                </button>`)}
            </div>
          </div>`:y}`}_titreFiche(){return this.simplifie?this.ctx.etat.reglages.enfants_creent_directement&&this.demande.mode===`creation`&&this.demande.statut===`a_faire`?w.creation.nouveauTicket:w.creation.jaiUneIdee:this.demande.mode===`creation`?w.creation.nouveauTicket:this.demande.mode===`regle`?w.recurrence.titreRegle:this._regleOrigine?w.recurrence.ticketRecurrent:w.fiche.titreFiche}render(){if(!this._brouillon)return y;let e=this.ctx.etat.projets.get(this._b.projet);return g`<dialog
      class=${[`fiche`,this.ctx.etroit?`plein-ecran`:``,this.simplifie?`simplifiee`:``].filter(Boolean).join(` `)}
      aria-labelledby="kf-fiche-titre"
      @cancel=${this._surAnnulation}
      @click=${e=>pr(e)&&!this._confirmation&&this._fermerSiRienAPerdre()}
    >
      <form class="fiche-form" novalidate @submit=${e=>void this._enregistrer(e)}>
        <div class="fiche-tete">
          <span class="projet-fiche"
            ><span class="pastille" style=${A({background:j(e?.couleur)})}></span
            >${e?.nom??``}</span
          >
          <h2 id="kf-fiche-titre" class=${this._regleOrigine?`titre-recurrent`:``}>
            ${e?`· `:``}${this._regleOrigine?js:y}${this._titreFiche()}
          </h2>
          <button type="button" class="bouton-icone fermer" aria-label=${w.fiche.fermer} @click=${this._fermer}>
            ${Gs}
          </button>
        </div>
        ${this._succes?g`<div class="fiche-corps"><p class="succes-idee" role="status">${this._succes}</p></div>`:g`<div class="fiche-corps">
                ${this._bandeaux()} ${this.simplifie?this._corpsSimplifie():this._corpsComplet()}
              </div>
              ${this._pied()}`}
      </form>
    </dialog>`}});var Ks=[`haute`,`normale`,`basse`],qs=[`en_retard`,`aujourdhui`,`sept_jours`,`sans_date`],Js=[`coup_de_main`,`obligatoire`],Ys=(e,t)=>e.includes(t)?e.filter(e=>e!==t):[...e,t];function Xs(e){let t=/* @__PURE__ */ new Map;for(let n of e){let e=B(n);e&&!t.has(e)&&t.set(e,n)}return[...t.values()]}function Zs(e){let t={},n=[...new Set(e.groupes)],r=Ks.filter(t=>e.priorites?.includes(t)),i=qs.filter(t=>e.echeances?.includes(t)),a=Js.filter(t=>e.natures?.includes(t)),o=Xs(e.etiquettes??[]);return n.length&&(t.groupes=n),e.sansResponsable&&(t.sansResponsable=!0),r.length&&(t.priorites=r),i.length&&(t.echeances=i),a.length&&(t.natures=a),o.length&&(t.etiquettes=o),Object.keys(t).length?t:void 0}function Qs(e,t){let{filtres:n,...r}=e,i=Zs(t);return i?{...r,filtres:i}:r}function $s(e,t){let n=t.groupes.length===1&&!t.membres.length&&!t.sansResponsable;return Qs({...e,groupe:n?t.groupes[0]:null,membres:t.membres.length?[...t.membres]:null},{...e.filtres,groupes:n?[]:t.groupes,sansResponsable:t.sansResponsable||void 0})}function ec(e,t){let{membres:n,groupes:r}=Ii(e);return!n.length&&!r.length?null:[.../* @__PURE__ */ new Set([...n,...r.flatMap(e=>t.groupes.get(e)?.membres??[])])]}function tc(e){let{filtres:t,...n}=e;return{...n,projets:e.type===`projet`?e.projets:null,...e.type===`personne`?{}:{membres:null,groupe:null},recherche:``}}function nc(e){let t=e.filtres??{},n=[],r=(e,t)=>{for(let r of t??[])n.push({critere:e,valeur:r})};if(e.type!==`projet`&&r(`projet`,e.projets),e.type!==`personne`){let t=Ii(e);r(`groupe`,t.groupes),r(`membre`,t.membres),t.sansResponsable&&r(`sansResponsable`,[``])}return r(`priorite`,t.priorites),r(`echeance`,t.echeances),r(`nature`,t.natures),r(`etiquette`,t.etiquettes),B(e.recherche)&&r(`mot`,[e.recherche.trim()]),n}function rc(e){let t=nc(e);return t.length?t.every(e=>e.critere===`mot`)?{type:`mot`,recherche:``}:{type:`vue`,vue:tc(e)}:null}var ic=e=>`${e.critere}:${e.critere===`etiquette`?B(e.valeur):e.valeur}`;function ac(e,t){return e.some(e=>ic(e)===ic(t))}function oc(e,t){let n=e.filtres??{};switch(t.critere){case`projet`:{let n=Ys(e.projets??[],t.valeur);return{...e,projets:n.length?n:null}}case`membre`:case`groupe`:case`sansResponsable`:{let n=Ii(e);return t.critere===`membre`?n.membres=Ys(n.membres,t.valeur):t.critere===`groupe`?n.groupes=Ys(n.groupes,t.valeur):n.sansResponsable=!n.sansResponsable,$s(e,n)}case`priorite`:return Qs(e,{...n,priorites:Ys(n.priorites??[],t.valeur)});case`echeance`:return Qs(e,{...n,echeances:Ys(n.echeances??[],t.valeur)});case`nature`:return Qs(e,{...n,natures:Ys(n.natures??[],t.valeur)});case`etiquette`:{let r=n.etiquettes??[],i=B(t.valeur),a=r.filter(e=>B(e)!==i);return Qs(e,{...n,etiquettes:a.length<r.length?a:[...r,t.valeur]})}case`mot`:return{...e,recherche:e.recherche.trim()===t.valeur?``:t.valeur}}}function sc(e,t){return ac(nc(e),t)?oc(e,t):e}function cc(e,t){let n=(t,n)=>t===void 0?e.valeur:n?w.archives.mention(t):t;switch(e.critere){case`projet`:{let r=t.projets.get(e.valeur);return n(r?.nom,r?.archive)}case`membre`:{let r=t.membres.get(e.valeur);return n(r?.prenom,r?.archive)}case`groupe`:{let r=t.groupes.get(e.valeur);return n(r?.nom,r?.archive)}case`sansResponsable`:return w.personne.sansResponsable;case`priorite`:return w.apercu.priorites[e.valeur];case`echeance`:return w.filtrer.echeances[e.valeur];case`nature`:return w.natures[e.valeur];case`etiquette`:return e.valeur;case`mot`:return w.filtrer.motPuce(e.valeur)}}function lc(e,t,n){return Xs([...Bi(t,tc(e),n).flatMap(e=>e.etiquettes),...e.filtres?.etiquettes??[]]).sort((e,t)=>B(e).localeCompare(B(t)))}function uc(e,t,n,r){let i=n.filter(e=>r.statuts.includes(e.statut));if(r.etroit||t.type!==`personne`)return i;let a=/* @__PURE__ */ new Set;for(let n of Fi(t,e)??e.membres.keys())for(let e of Ui(i,n))a.add(e.id);for(let n of Ki(e,t,i))for(let e of n.tickets)a.add(e.id);return i.filter(e=>a.has(e.id))}function dc(e,t,n,r){return uc(e,t,n,r).length}function fc(e,t,n,r,i){let a=t=>uc(e,t,Bi(e,t,r),i).some(e=>e.id===n);return a(t)?`montre`:a(tc(t))?`masque`:`absent`}function pc(e,t){let n=e=>e.critere===`projet`?t.projets.has(e.valeur):e.critere===`membre`?t.membres.has(e.valeur):e.critere!==`groupe`||t.groupes.has(e.valeur);return nc(e).filter(e=>!n(e)).reduce(sc,e)}function mc(e,t){if(!e||typeof e!=`object`)return;let n=e,r=e=>Array.isArray(e)?e.filter(e=>typeof e==`string`&&e.trim()!==``):[],i=t!==`personne`;return Zs({groupes:i?r(n.groupes):[],sansResponsable:i&&n.sansResponsable===!0?!0:void 0,priorites:r(n.priorites),echeances:r(n.echeances),natures:r(n.natures),etiquettes:r(n.etiquettes)})}var hc=`kanban_familial_vues`,gc=1e4,_c=Symbol(`expiration`),vc=[`globale`,`projet`,`personne`],yc=[`aucun`,`projet`,`personne`],bc=e=>e===null||Array.isArray(e)&&e.every(e=>typeof e==`string`);function xc(e){if(!e||typeof e!=`object`)return null;let t=e;if(typeof t.id!=`string`||!t.id||typeof t.nom!=`string`||t.nom.trim().length===0||t.nom.length>40||!vc.includes(t.type)||!yc.includes(t.regroupement)||!bc(t.projets)||!bc(t.membres)||t.groupe!==null&&typeof t.groupe!=`string`||typeof t.epinglee!=`boolean`)return null;let n=mc(t.filtres,t.type);return{id:t.id,nom:t.nom,type:t.type,projets:t.projets,membres:t.membres,groupe:t.groupe,regroupement:t.regroupement,epinglee:t.epinglee,...n?{filtres:n}:{}}}function Sc(e){if(!e||typeof e!=`object`)return[];let t=e;if(t.version!==1||!Array.isArray(t.vues))return[];let n=[];for(let e of t.vues){let t=xc(e);if(t&&!n.some(e=>e.id===t.id)&&n.push(t),n.length>=20)break}return n}function Cc(e){return{version:1,vues:[...e]}}function wc(e,t){if(t.length>=20)return w.vues.tropDeVues;let n=e.trim();return n?n.length>40?w.vues.nomLong:null:w.vues.nomVide}function Tc(){try{if(typeof crypto<`u`&&typeof crypto.randomUUID==`function`)return crypto.randomUUID()}catch{}return`vue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}function Ec(e,t){let n=Zs(t.filtres??{});return{id:Tc(),nom:e.trim(),type:t.type,projets:t.projets?[...t.projets]:null,membres:t.membres?[...t.membres]:null,groupe:t.groupe,regroupement:t.regroupement,epinglee:!1,...n?{filtres:n}:{}}}function Dc(e,t){return e.membres?.some(e=>t.membres.get(e)?.archive)||e.filtres?.groupes?.some(e=>t.groupes.get(e)?.archive)?!1:!(e.groupe&&t.groupes.get(e.groupe)?.archive)}function Oc(e,t){let n=e.projets?.filter(e=>t.projets.has(e))??null,r=e.membres?.filter(e=>t.membres.has(e))??null,i=e.groupe&&t.groupes.has(e.groupe)?e.groupe:null;return pc({type:e.type,projets:n&&n.length?n:null,membres:r&&r.length?r:null,groupe:i,regroupement:e.regroupement,recherche:``,...e.filtres?{filtres:e.filtres}:{}},t)}var kc=class{connexion;stockageLocal;horloge;delai;_local=!1;_charge=!1;constructor(e,t,n=Ot,r=gc){this.connexion=e,this.stockageLocal=t,this.horloge=n,this.delai=r}get local(){return this._local}get charge(){return this._charge}async charger(){if(this.connexion){let e=null;try{let t=new Promise(t=>{e=this.horloge.setTimeout(()=>t(_c),this.delai)}),n=await Promise.race([this.connexion.sendMessagePromise({type:`frontend/get_user_data`,key:hc}),t]);return n===_c?(console.warn(`Kanban familial : vues non lues (délai dépassé)`),null):(this._local=!1,this._charge=!0,Sc(n?.value))}catch(e){if(E(e)!==`unknown_command`)return console.warn(`Kanban familial : vues non lues`,e),null;console.warn(`Kanban familial : vues lues dans localStorage`,e)}finally{e!==null&&this.horloge.clearTimeout(e)}}return this._local=!0,this._charge=!0,this._chargerLocal()}async enregistrer(e){if(!this._charge)return!1;let t=Cc(e);if(!this._local&&this.connexion)try{return await this.connexion.sendMessagePromise({type:`frontend/set_user_data`,key:hc,value:t}),!0}catch(e){return console.warn(`Kanban familial : vues non enregistrées`,e),!1}try{return this.stockageLocal?(this.stockageLocal.setItem(hc,JSON.stringify(t)),!0):!1}catch{return!1}}_chargerLocal(){try{let e=this.stockageLocal?.getItem(hc);return e?Sc(JSON.parse(e)):[]}catch{return[]}}};D(`kf-menu-vues`,class extends k{static properties={vues:{attribute:!1},_nom:{state:!0},_erreur:{state:!0}};surEnregistrer=async()=>null;surOuvrir=()=>void 0;surEpingler=async()=>null;surSupprimer=async()=>null;surFermer=()=>void 0;constructor(){super(),this.vues=[],this._nom=``,this._erreur=``}firstUpdated(){P(this.querySelector(`dialog`)),this.querySelector(`input[name=nom]`)?.focus()}_fermer=e=>{e?.preventDefault(),this.surFermer()};async _enregistrer(e){e.preventDefault();let t=await this.surEnregistrer(this._nom);this._erreur=t??``,t||(this._nom=``)}async _agir(e,t){let n=await e(t);this._erreur=n??``}render(){return g`<dialog
      aria-labelledby="kf-titre-vues"
      @cancel=${this._fermer}
      @click=${e=>pr(e)&&this._fermer()}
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
          ${this._erreur?g`<span class="erreur" role="alert">${this._erreur}</span>`:y}
          <div class="boutons">
            <button type="submit" class="bouton primaire">${w.vues.valider}</button>
          </div>
        </form>
        ${this.vues.length===0?g`<p class="mention">${w.vues.aucune}</p>`:g`<ul class="liste-vues-enregistrees">
              ${this.vues.map(e=>g`<li data-vue=${e.id}>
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
    </dialog>`}});var Ac=`kanban-familial:panneaux`,jc=1,Mc=[`membres`,`ecrans`,`options`,`tirelires`,`notifications`,`groupes`,`projets`,`recurrences`,`assistants`,`archives`],Nc=/* @__PURE__ */ new Set([`a-verifier`,`a-valider`,`envies:a-repondre`,`envies:proposees`,...z.map(e=>`colonne:${e}`),...Mc.map(e=>`param:${e}`)]),Pc=/^couloir:(?:globale|projet|personne):(?:sans|(membre|groupe|projet):(.+))$/,Fc=/^prendre:(.+)$/;function Ic(e,t){return`couloir:${e}:${t}`}function Lc(e,t){return e===`param:archives`?!1:e===`a-verifier`||e===`a-valider`||e.startsWith(`param:`)?!t:!0}function Rc(e){return Nc.has(e)||Pc.test(e)||Fc.test(e)}function zc(e,t){let n=Fc.exec(e)?.[1];if(n!==void 0)return t.groupes.has(n);let[,r,i]=Pc.exec(e)??[];return!r||!i||i===`?`?!0:r===`membre`?t.membres.has(i):r===`groupe`?t.groupes.has(i):t.projets.has(i)}function Bc(e){let t=/* @__PURE__ */ new Map;try{let n=JSON.parse(e?.getItem(`kanban-familial:panneaux`)??`null`);if(n?.v!==jc||typeof n.choix!=`object`||n.choix===null)return t;for(let[e,r]of Object.entries(n.choix))typeof r==`boolean`&&Rc(e)&&t.set(e,r)}catch{}return t}function Vc(e,t){try{e?.setItem(Ac,JSON.stringify({v:jc,choix:Object.fromEntries(t)}))}catch{}}function Hc(e,t,n,r){let i=new Set(t),a=[...e].filter(([e])=>!i.has(e)&&zc(e,r)),o=Math.max(0,200-i.size);return new Map([...a.slice(Math.max(0,a.length-o)),...[...i].map(e=>[e,n])])}function Uc(e){let t=[...e.membres.values()],n=t.some(t=>t.role===`enfant`||e.etoiles.has(t.id)),r=t.some(e=>e.archive)||[...e.groupes.values()].some(e=>e.archive),i=e.assistants!==null;return Mc.filter(e=>(e!==`tirelires`||n)&&(e!==`archives`||r)&&(e!==`assistants`||i)).map(e=>`param:${e}`)}var Wc=g`<svg
  class="chevron-replier"
  width="18"
  height="18"
  viewBox="0 0 18 18"
  aria-hidden="true"
>
  <path
    d="M4.5 7l4.5 4.5L13.5 7"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    fill="none"
  ></path>
</svg>`,Gc=e=>`kf-contenu-${e.replace(/[^\w-]/g,`-`)}`;function K(e,t){return e?e.ouvert(t)?` repliable`:` repliable reduit`:``}function q(e,t){if(!e)return g`<div class=${t.classe}>
      <h2 id=${t.titreId}>${t.titre}</h2>
      ${t.nombre??y}
      ${t.mention?g`<span class="espace"></span><span class="mention">${t.mention}</span>`:y}
      ${t.actions?g`<span class="espace"></span>${t.actions}`:y}
    </div>`;let n=e.ouvert(t.id),r=t.erreur?w.panneaux.erreur:t.resume;return g`<div class="${t.classe} tete-repliable">
    <h2>
      <button
        type="button"
        class="replier"
        data-replier=${t.id}
        aria-expanded=${n?`true`:`false`}
        aria-controls=${Gc(t.id)}
        @click=${()=>e.basculer(t.id)}
      >
        <span class="textes-replier">
          <span class="titre-panneau" id=${t.titreId}>${t.titre}</span>
          ${t.nombre??y}
          ${n&&t.mention?g`<span class="mention mention-replier">${t.mention}</span>`:y}
          ${!n&&r?g`<span class="resume-panneau ${t.erreur?`erreur`:``}">${r}</span>`:y}
        </span>
        ${Wc}
      </button>
    </h2>
    ${t.actions??y}
  </div>`}function J(e,t,n){return e?g`<div id=${Gc(t)} class="contenu-repliable" ?hidden=${!e.ouvert(t)}>${n}</div>`:n}function Kc(e,t,n){return!e.panneaux||e.panneaux.ouvert(t)?!0:(e.panneaux.montrer(t),!n)}D(`kf-param-archives`,class extends k{static properties={ctx:{attribute:!1},_erreur:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._erreur=null,this._envoi=null}async _reactiver(e,t,n){this._envoi=n,this._erreur=null;try{await this.appel(e,{...t,archive:!1})}catch(e){this._erreur=L(e,[]).global}finally{this._envoi=null}}render(){let e=w.parametres.archives,{etat:t}=this.ctx,n=[...t.membres.values()].filter(e=>e.archive),r=[...t.groupes.values()].filter(e=>e.archive),i=n.length+r.length;if(!i)return y;let a=w.parametres.membres,o=this.ctx.panneaux,s=`param:archives`;return g`<section class="carte-param archives${K(o,s)}" aria-labelledby="kf-param-archives">
      ${q(o,{id:s,classe:`tete-param`,titreId:`kf-param-archives`,titre:e.titre,nombre:g`<span class="nombre">${i}</span>`,resume:[...n.map(e=>e.prenom),...r.map(e=>e.nom)].join(`, `)})}
      ${J(o,s,g`<div id="kf-param-archives-liste" class="liste-archives">
            <p class="aide">${e.aide}</p>
            ${this._erreur?g`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:y}
            ${n.length?g`<h3 class="sous-titre-param">${e.membres}</h3>
                  ${n.map(t=>g`<div class="ligne-param archive-grise" data-membre-archive=${t.id}>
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
                    </div>`)}`:y}
            ${r.length?g`<h3 class="sous-titre-param">${e.groupes}</h3>
                  ${r.map(t=>g`<div class="ligne-param archive-grise" data-groupe-archive=${t.id}>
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
                    </div>`)}`:y}
          </div>`)}
    </section>`}});var qc=`https://github.com/JulienChafraix/kanban-familial/blob/main/docs/guide/`;function Jc(e){return`${qc}${w.parametres.assistants.guidePage}#${e}`}D(`kf-param-assistants`,class extends k{static properties={ctx:{attribute:!1},_infos:{state:!0},_erreurLecture:{state:!0},_erreur:{state:!0},_envoi:{state:!0},_copiee:{state:!0},_tout:{state:!0}};appel=()=>Promise.resolve();copierTexte=e=>navigator.clipboard.writeText(e);_lu=void 0;_lecture=0;constructor(){super(),this._infos=null,this._erreurLecture=!1,this._erreur=null,this._envoi=!1,this._copiee=!1,this._tout=!1}updated(){let e=this.ctx?.etat.assistants??null;e&&e!==this._lu&&(this._lu=e,this.relire())}async relire(){let e=++this._lecture;try{let t=await this.appel(`assistants/etat`);if(e!==this._lecture)return;this._infos=t,this._erreurLecture=!1}catch{if(e!==this._lecture)return;this._erreurLecture=!0}}async _modifier(e){let t=this.ctx.etat.assistants;if(t&&!this._envoi){this._envoi=!0,this._erreur=null;try{await this.appel(`assistants/modifier`,{version:t.version,...e})}catch(e){this._erreur=L(e,[]).global??``}finally{this._envoi=!1}}}async _copier(e){try{await this.copierTexte(e),this._copiee=!0}catch{this._copiee=!1}}_interrupteur(e,t,n,r){return g`<div class="ligne-option" data-reglage=${n}>
      <span class="texte-option"><strong>${e}</strong><span class="aide">${r}</span></span>
      <button
        type="button"
        role="switch"
        class="interrupteur"
        aria-checked=${t?`true`:`false`}
        aria-label=${e}
        ?disabled=${!this.ctx.actif||this._envoi}
        @click=${()=>void this._modifier({[n]:!t})}
      >
        <span></span>
      </button>
    </div>`}_modes(e){let t=w.parametres.assistants,n=[[`lire`,t.lire,t.lireTexte],[`agir`,t.agir,t.agirTexte]];return g`<section class="section-assistants" aria-labelledby="kf-assistants-peuvent">
      <h3 id="kf-assistants-peuvent" class="sous-titre-param">${t.peuvent}</h3>
      <div class="modes-assistants" role="radiogroup" aria-labelledby="kf-assistants-peuvent">
        ${n.map(([t,n,r])=>g`<button
            type="button"
            role="radio"
            class="mode-assistants ${e.mode===t?`choisi`:``}"
            data-mode=${t}
            aria-checked=${e.mode===t?`true`:`false`}
            ?disabled=${!this.ctx.actif||this._envoi}
            @click=${()=>e.mode===t?void 0:void this._modifier({mode:t})}
          >
            <span class="pastille-radio" aria-hidden="true"></span>
            <span><strong>${n}</strong><span class="aide">${r}</span></span>
          </button>`)}
      </div>
      <p class="aide jamais-assistants">${t.jamais}</p>
    </section>`}_effet(e,t){let n=w.parametres.assistants;return t?e.mode===`agir`?n.effetAgir:n.effetLire:n.effetNon}_case(e,t){let n=w.parametres.assistants,r=t.membre_id?this.ctx.etat.membres.get(t.membre_id):void 0,i=e.comptes.includes(t.id),a=new Set((this._infos?.candidats??[]).map(e=>e.id)),o=e.comptes.filter(e=>a.has(e)),s=i?o.filter(e=>e!==t.id):[...o,t.id];return g`<button
      type="button"
      role="checkbox"
      class="case-assistants ${i?`cochee`:``}"
      data-compte=${t.id}
      aria-checked=${i?`true`:`false`}
      aria-describedby=${`kf-effet-assistant-${t.id}`}
      ?disabled=${!this.ctx.actif||this._envoi}
      @click=${()=>void this._modifier({comptes:s})}
    >
      <span class="boite-case" aria-hidden="true">${i?`✓`:y}</span>
      ${r?g`<kf-avatar .membre=${r} .taille=${32}></kf-avatar>`:y}
      <span class="nom-case">
        <strong>${r?r.prenom:n.adminSansMembre(t.nom)}</strong>
        <span class="effet-case" id=${`kf-effet-assistant-${t.id}`}>${this._effet(e,i)}</span>
      </span>
    </button>`}_qui(e){let t=w.parametres.assistants,n=this._infos?.candidats??[],r=new Set(n.map(e=>e.membre_id)),i=[...this.ctx.etat.membres.values()].filter(e=>!e.archive&&e.role===`enfant`&&!r.has(e.id));return g`<section class="section-assistants" aria-labelledby="kf-assistants-qui">
      <h3 id="kf-assistants-qui" class="sous-titre-param">${t.qui}</h3>
      <p class="aide">${t.quiAide}</p>
      <div class="cases-assistants" role="group" aria-labelledby="kf-assistants-qui">
        ${n.map(t=>this._case(e,t))}
        ${i.map(e=>g`<div class="case-assistants grisee" data-membre=${e.id}>
            <span class="boite-case" aria-hidden="true"></span>
            <kf-avatar .membre=${e} .taille=${32}></kf-avatar>
            <span class="nom-case"><strong>${e.prenom}</strong><span class="effet-case">${t.nonConcerne}</span></span>
          </div>`)}
      </div>
      ${this._infos&&!n.length?g`<p class="aide">${t.aucunCandidat}</p>`:y}
    </section>`}_recoit(e){let t=w.parametres.assistants;return g`<section class="section-assistants" aria-labelledby="kf-assistants-recoit">
      <h3 id="kf-assistants-recoit" class="sous-titre-param">${t.recoit}</h3>
      <p class="aide">${t.recoitAide}</p>
      ${this._interrupteur(t.etoiles,e.etoiles,`etoiles`,e.etoiles?t.etoilesOui:t.etoilesNon)}
      <div class="envoye-assistants">
        <div class="encadre-assistants envoye"><strong>${t.envoye}</strong><p>${t.envoyeTexte}</p></div>
        <div class="encadre-assistants jamais"><strong>${t.jamaisEnvoye}</strong><p>${t.jamaisEnvoyeTexte}</p></div>
      </div>
    </section>`}_etatMcp(e){let t=w.parametres.assistants,n=this._infos;if(!n)return y;let r=n.serveur_mcp,i=[];if(!r.trouve)i.push([`alerte`,t.mcpAbsent]);else if(r.plusieurs&&i.push([`alerte`,t.mcpPlusieurs]),r.tous_outils?i.push([`alerte`,t.mcpTous]):r.kanban_servi===!1?i.push([`alerte`,t.mcpNonServi]):i.push([`ok`,t.mcpOk(n.gestes_proposes)]),r.lecture_seule&&e.mode===`agir`&&i.push([`info`,t.mcpLectureSeule]),r.exiger_admin||r.tous_outils){let r=n.candidats.filter(t=>!t.admin&&e.comptes.includes(t.id)).map(e=>(e.membre_id?this.ctx.etat.membres.get(e.membre_id)?.prenom:void 0)??e.nom);r.length&&i.push([`alerte`,t.nonAdmin(r)])}return i.map(([e,t])=>g`<p class="etat-mcp ${e}" role="status">${t}</p>`)}_brancher(e){let t=w.parametres.assistants,n=this._infos?.adresse,r=[[`claude`,t.claude,t.claudeTexte],[`gemini`,t.gemini,t.geminiTexte],[`assist`,t.assist,t.assistTexte]];return g`<section class="section-assistants" aria-labelledby="kf-assistants-brancher">
      <h3 id="kf-assistants-brancher" class="sous-titre-param">${t.brancher}</h3>
      <p class="aide">${t.brancherAide}</p>
      ${n?g`<div class="adresse-assistants">
              <code aria-label=${t.adresse}>${n.url}</code>
              <button type="button" class="bouton petit copier-adresse" @click=${()=>void this._copier(n.url)}>
                ${this._copiee?t.copiee:t.copier}
              </button>
            </div>
            ${n.externe?y:g`<p class="etat-mcp alerte adresse-locale">${t.adresseLocale}</p>`}`:this._infos?g`<p class="etat-mcp alerte">${t.sansAdresse}</p>`:y}
      ${this._etatMcp(e)}
      ${this._infos?g`<button type="button" class="lien reverifier" @click=${()=>void this.relire()}>${t.reverifier}</button>`:y}
      <ul class="clients-assistants" aria-label=${t.clients}>
        ${r.map(([e,n,r])=>g`<li>
            <strong>${n}</strong>
            <span class="aide">${r}</span>
            <a href=${Jc(e)} target="_blank" rel="noopener noreferrer" aria-label=${t.guideLien(n)}
              >${t.clients}</a
            >
          </li>`)}
      </ul>
    </section>`}_quand(e){let t=new Date(e);return`${Xt(e)} ${Bt(t)}`}_ligne(e){let t=w.parametres.assistants,n=(e.membre_id?this.ctx.etat.membres.get(e.membre_id)?.prenom:void 0)??e.compte??t.quiInconnu,r;if(e.resultat===`refus`)r=t.refuse((e.code?t.motifs[e.code]:void 0)??t.motifAutre);else{let n=t.gestes[e.geste]??e.geste,i=e.titre?t.cite(e.titre):e.tickets.length>1?t.tachesN(e.tickets.length):``;r=i?`${n} ${i}`:n}let i=e.via.client??(e.via.plateforme?t.via[e.via.plateforme]:void 0)??e.via.agent??``;return g`<li class="geste-assistant ${e.resultat}" data-geste=${e.geste}>
      <span class="quand">${this._quand(e.le)}</span>
      <strong class="qui">${n}</strong>
      <span class="quoi">${r}</span>
      ${i?g`<span class="via">${i}</span>`:y}
    </li>`}_journal(){let e=w.parametres.assistants,t=this._infos?.journal??[],n=this._tout?t:t.slice(0,10);return g`<section class="section-assistants" aria-labelledby="kf-assistants-journal">
      <div class="tete-journal-assistants">
        <h3 id="kf-assistants-journal" class="sous-titre-param">${e.journal}</h3>
        <span class="mention">${e.journalMention}</span>
      </div>
      ${t.length?g`<ol class="journal-assistants">
            ${n.map(e=>this._ligne(e))}
          </ol>`:g`<p class="aide">${e.journalVide}</p>`}
      ${t.length>10?g`<button type="button" class="lien voir-journal" @click=${()=>this._tout=!this._tout}>
            ${this._tout?e.voirMoins:e.voir100}
          </button>`:y}
      <p class="aide">${e.journalAide}</p>
    </section>`}_resume(e){let t=w.parametres.assistants;return e.actif?t.resume(e.mode===`agir`,e.comptes.length):t.resumeEteint}render(){let e=this.ctx.etat.assistants;if(!e)return y;let t=w.parametres.assistants,n=this.ctx.panneaux,r=`param:assistants`;return g`<section class="carte-param assistants${K(n,r)}" aria-labelledby="kf-param-assistants">
      ${q(n,{id:r,classe:`tete-param`,titreId:`kf-param-assistants`,titre:t.titre,resume:this._resume(e),erreur:this._erreur!==null})}
      ${J(n,r,g`<div class="contenu-assistants">
          <p class="aide">${t.intro}</p>
          ${this._interrupteur(t.autoriser,e.actif,`actif`,g`<span class="tag-nouveau">${t.nouveau}</span> ${t.aideAutoriser}`)}
          ${this._erreur?g`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:y}
          ${this._erreurLecture?g`<p class="etat-mcp alerte" role="alert">
                ${t.erreurLecture}
                <button type="button" class="lien" @click=${()=>void this.relire()}>${t.reessayer}</button>
              </p>`:y}
          ${e.actif?g`${this._modes(e)} ${this._qui(e)} ${this._recoit(e)} ${this._brancher(e)} ${this._journal()}`:g`<p class="aide eteint-assistants">${t.eteintExplication}</p>`}
        </div>`)}
    </section>`}});function Y(e){return Math.max(0,e?.disponible??0)}function Yc(e){return Math.max(0,e?.reserve??0)}function Xc(e,t){if(!e)return 0;let n=new Date(e.semaine_fin).getTime();return!Number.isNaN(n)&&t.getTime()>=n?0:Math.max(0,e.semaine)}function Zc(e,t){return Math.max(0,t-Y(e))}function Qc(e,t){let n=Y(e);return Array.from({length:Math.max(0,t)},(e,t)=>t<n)}function $c(e,t){let n=e?.envies_jour;if(!n||typeof n.limite!=`number`)return null;let r=new Date(n.fin).getTime(),i=!Number.isNaN(r)&&t.getTime()>=r?0:Math.max(0,n.faites),a=Math.max(0,n.limite-i);return{limite:n.limite,faites:i,reste:a,fini:a===0}}function el(e,t,n){return e.gains.get(mr(t,n))??0}function tl(e,t,n){if(t.reglages.etoiles_actives===!1)return null;let r=t.membres.get(n);return!r||r.role!==`enfant`?null:e.profil===`parent`||e.profil===`enfant`&&e.membreId===n?t.etoiles.get(n)??null:null}function nl(e,t){let n=e.projets.get(t);return n&&!n.archive?t:to(e,null)}function rl(e){let t=w.parametres.tirelires.lignes,n=w.parametres.tirelires.raisons,r=e.titre??``;switch(e.type){case`gain`:return t.gain(r);case`retrait`:{let i=e.cause===`sortie_fait`||e.cause===`nature`||e.cause===`assignes`?n[e.cause]:n.autre;return t.retrait(e.montant,`${i}${e.plancher?t.tirelireVide:``}`,r)}case`reservation`:return t.reservation(Math.abs(e.reserve),r);case`debit`:return t.debit(Math.abs(e.reserve),r);case`remboursement`:return t.remboursement(Math.abs(e.montant),r);case`correction`:return t.correction(e.montant,e.motif??``)}}function il(e,t){let n=w.parametres.tirelires;return e.par?n.par(t.membres.get(e.par)?.prenom??e.par):n.parAutomatisation}D(`kf-param-etoiles`,class extends k{static properties={ctx:{attribute:!1},_correction:{state:!0},_envoi:{state:!0},_erreur:{state:!0},_journaux:{state:!0}};appel=()=>Promise.resolve();_lectures=/* @__PURE__ */ new Map;constructor(){super(),this._correction=null,this._envoi=!1,this._erreur=null,this._journaux=/* @__PURE__ */ new Map}willUpdate(e){let t=e.get(`ctx`);if(t&&this._journaux.size)for(let e of[...this._journaux.keys()])t.etat.etoiles.get(e)!==this.ctx.etat.etoiles.get(e)&&this._lireJournal(e)}_dispo(e){return Y(this.ctx.etat.etoiles.get(e))}ouvrir(e){this._correction={membreId:e,montant:-2,motif:w.parametres.tirelires.motifExemple},this._lireJournal(e)}_corriger(e){this._erreur=null,this._correction=this._correction?.membreId===e?null:{membreId:e,montant:0,motif:``}}_majCorrection(e){if(!this._correction)return;let t=Math.max(-999,Math.min(999,e.montant??this._correction.montant));this._correction={...this._correction,...e,montant:t}}_ajuster(e){this._correction&&this._majCorrection({montant:this._correction.montant+e})}_refusLocal(e){let t=w.parametres.tirelires;if(e.montant===0)return t.nul;let n=this._dispo(e.membreId);return n+e.montant<0?t.negatif(n):null}async _enregistrer(){let e=this._correction;if(!(!e||this._envoi||this._refusLocal(e))){this._envoi=!0,this._erreur=null;try{let t={membre_id:e.membreId,montant:e.montant},n=e.motif.trim();n&&(t.motif=n.slice(0,200)),await this.appel(`etoiles/corriger`,t),this._correction=null,this._journaux.has(e.membreId)&&this._lireJournal(e.membreId)}catch(e){let t=L(e,[`montant`,`motif`]);this._erreur=t.global??Object.values(t.champs)[0]??null}finally{this._envoi=!1}}}_poserJournal(e,t){let n=new Map(this._journaux);t===null?n.delete(e):n.set(e,t),this._journaux=n}async _lireJournal(e){let t=(this._lectures.get(e)??0)+1;this._lectures.set(e,t),Array.isArray(this._journaux.get(e))||this._poserJournal(e,`chargement`);let n=()=>this._journaux.has(e)&&this._lectures.get(e)===t;try{let t=await this.appel(`etoiles/journal`,{membre_id:e,limite:20});n()&&this._poserJournal(e,t?.mouvements??[])}catch{n()&&this._poserJournal(e,`erreur`)}}_basculerJournal(e){this._journaux.has(e)?this._poserJournal(e,null):this._lireJournal(e)}_formulaire(e,t){let n=w.parametres.tirelires,r=this._dispo(e.id),i=this._refusLocal(t);return g`<div class="correction-etoiles" data-correction=${e.id}>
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
          .value=${N(String(t.montant))}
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
          .value=${N(t.motif)}
          @input=${e=>this._majCorrection({motif:e.target.value})}
        />
      </label>
      ${i&&t.montant!==0?g`<span class="erreur-champ" role="alert">${i}</span>`:y}
      ${this._erreur?g`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:y}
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
    </div>`}_journal(e){let t=w.parametres.tirelires,n=this._journaux.get(e.id);return n===void 0?y:n===`chargement`?g`<p class="aide journal-etoiles">${t.chargement}</p>`:n===`erreur`?g`<p class="erreur-champ journal-etoiles" role="alert">${t.erreurJournal}</p>`:n.length?g`<ol class="journal-etoiles" aria-label=${t.historiqueNom(e.prenom)}>
      ${n.map(e=>g`<li data-type=${e.type}>
          <span class="date-journal">${Xt(e.le)}</span>
          <span class="texte-journal">${rl(e)}</span>
          <span class="mention">${il(e,this.ctx.etat)}</span>
        </li>`)}
    </ol>`:g`<p class="aide journal-etoiles">${t.aucun}</p>`}_ligne(e){let t=w.parametres.tirelires,n=this.ctx.etat.etoiles.get(e.id),r=Y(n),i=Yc(n),a=this._correction?.membreId===e.id?this._correction:null,o=this._journaux.has(e.id);return g`<div class="ligne-param ligne-tirelire" data-membre=${e.id}>
        <kf-avatar .membre=${e} .taille=${36}></kf-avatar>
        <span class="nom-param">${e.prenom}</span>
        <span class="chiffres-tirelire">
          <strong class="dispo-tirelire"
            ><span aria-hidden="true">${t.disponible(r)}</span
            ><span class="visuellement-cache">${t.disponibleLong(r)}</span></strong
          >
          ${i?g`<span class="mention">${t.reserve(i)}</span>`:y}
          <span class="mention">${t.semaine(Xc(n,this.ctx.maintenant))}</span>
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
      ${a?this._formulaire(e,a):y} ${this._journal(e)}`}render(){let e=w.parametres.tirelires,{membres:t,etoiles:n}=this.ctx.etat,r=[...t.values()].filter(e=>e.role===`enfant`||n.has(e.id));if(!r.length)return y;let i=r.filter(e=>!e.archive),a=r.filter(e=>e.archive),o=this.ctx.panneaux,s=`param:tirelires`,c=g`<p class="aide">${e.aide}</p>
      ${i.map(e=>this._ligne(e))}
      ${a.length?g`<details class="tirelires-archives">
            <summary>${e.archives(a.length)}</summary>
            ${a.map(e=>this._ligne(e))}
          </details>`:y}`;return g`<section class="carte-param tirelires${K(o,s)}" aria-labelledby="kf-param-tirelires">
      ${q(o,{id:s,classe:`tete-param`,titreId:`kf-param-tirelires`,titre:e.titre,resume:i.map(e=>e.prenom).join(`, `)})}
      ${J(o,s,c)}
    </section>`}}),D(`kf-param-groupes`,class extends k{static properties={ctx:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_archivage:{state:!0},_refus:{state:!0},_ouverts:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,this._envoi=!1}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.groupes.get(e);this._edition=e,this._form=t?{nom:t.nom,membres:[...t.membres]}:{nom:``,membres:[]}}async _executer(e,t=null){this._envoi=!0,this._global=null,this._refus=null,this._ouverts=null;try{return await e(),!0}catch(e){let n=L(e,[`nom`,`membres`]);return this._erreurs=n.champs,this._global=n.global,t&&E(e)===`conflict`&&(this._refus=t),!1}finally{this._envoi=!1}}demanderArchivage(e){this.ouvrir(e),this._archivage=!0}async _archiver(){let e=this._edition;e&&e!==`nouveau`&&(this._archivage=!1,await this._executer(()=>this.appel(`groupe/archiver`,{groupe_id:e,archive:!0}),`archiver`)?this.ouvrir(null):this._refus===`archiver`&&(this._ouverts=zr(this.ctx.etat,e).map(e=>e.titre)))}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;let r=t.nom.trim();if(!r){this._erreurs={nom:w.parametres.nomVide};return}let i;if(n===`nouveau`)i=await this._executer(()=>this.appel(`groupe/creer`,{nom:r,membres:t.membres}));else{let e=this.ctx.etat.groupes.get(n);if(!e)return;let a={};if(r!==e.nom&&(a.nom=r),e.regle_auto===null&&JSON.stringify(t.membres)!==JSON.stringify(e.membres)&&(a.membres=t.membres),!Object.keys(a).length){this.ouvrir(null);return}i=await this._executer(()=>this.appel(`groupe/modifier`,{groupe_id:n,...a}))}i&&this.ouvrir(null)}async _supprimer(){let e=this._edition;e&&(this._confirmation=!1,await this._executer(()=>this.appel(`groupe/supprimer`,{groupe_id:e}),`supprimer`)&&this.ouvrir(null))}_regle(e){let t=w.parametres.groupes.regles;return e.regle_auto?t[e.regle_auto]:t.libre}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return y;let n=w.parametres.groupes,r=t===`nouveau`?null:this.ctx.etat.groupes.get(t)??null,i=r?.regle_auto!=null;return g`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?g`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${Wr(this._ouverts)}
            ${this._refus===`supprimer`&&r&&!i?g`<span class="aide">${n.refusAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${()=>this._archivage=!0}>
                    ${w.parametres.archiver}
                  </button>`:y}
          </div>`:y}
      ${i?g`<p class="aide">${n.parDefaut}</p>`:y}
      <div class="champ-fiche">
        <label for="kf-groupe-nom">${n.nom}</label>
        <input
          id="kf-groupe-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom?`true`:`false`}
          .value=${N(e.nom)}
          @input=${e=>this._form={...this._form,nom:e.target.value}}
        />
        ${R(`kf-groupe-nom-erreur`,this._erreurs.nom)}
      </div>
      ${i?y:g`<fieldset class="champ-fiche cases">
            <legend class="etiquette-champ">${n.membres}</legend>
            ${ta(this.ctx.etat).map(t=>g`<label class="case-membre">
                <input
                  type="checkbox"
                  .checked=${e.membres.includes(t.id)}
                  @change=${e=>{let n=e.target.checked;this._form={...this._form,membres:n?[...this._form.membres,t.id]:this._form.membres.filter(e=>e!==t.id)}}}
                />
                <kf-avatar .membre=${t} .taille=${24}></kf-avatar>${t.prenom}
              </label>`)}
          </fieldset>`}
      ${r&&!i&&Lr(this.ctx.etat,r.id)?g`<p class="aide">${n.refusAide}</p>`:y}
      ${this._archivage?g`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${n.confirmerArchivage(r?.nom??``)}
            .libelle=${w.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._archiver()}
            .surAnnuler=${()=>this._archivage=!1}
          ></kf-confirmation-inline>`:this._confirmation?g`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.nom??``)}
            .libelle=${w.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:g`<div class="boutons">
            ${r&&!i?g`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._confirmation=!0}>
                  ${w.parametres.supprimer}
                </button>
                <button type="button" class="bouton archiver" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._archivage=!0}>
                  ${w.parametres.archiver}
                </button>`:y}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${w.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${w.parametres.enregistrer}</button>
          </div>`}
    </form>`}render(){let e=w.parametres.groupes,{etat:t}=this.ctx,n=this.ctx.panneaux,r=`param:groupes`,i=na(t),a=()=>{Kc(this.ctx,r,this._edition!==null)&&this.ouvrir(`nouveau`)},o=g`${this._edition===`nouveau`?this._formulaire():y}
      ${i.map(n=>g`<div class="ligne-param" data-groupe=${n.id}>
            <span class="nom-param">${n.nom}</span>
            <span class="avatars">
              ${n.membres.map(e=>{let n=t.membres.get(e);return n?g`<kf-avatar .membre=${n} .taille=${26}></kf-avatar>`:y})}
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
          ${this._edition===n.id?this._formulaire():y}`)}`;return g`<section class="carte-param${K(n,r)}" aria-labelledby="kf-param-groupes">
      ${q(n,{id:r,classe:`tete-param`,titreId:`kf-param-groupes`,titre:e.titre,resume:i.map(e=>e.nom).join(`, `),actions:g`<button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${a}>${e.creer}</button>`})}
      ${J(n,r,o)}
    </section>`}}),D(`kf-choix-avatar`,class extends k{static properties={apercu:{attribute:!1},actuel:{attribute:!1},valeur:{attribute:!1},etiquette:{type:String}};surChoisir=()=>void 0;constructor(){super(),this.actuel=null,this.valeur={avatar:null,avatar_kawaii:null},this.etiquette=``}render(){let e=w.parametres.membres,{avatar:t}=this.valeur,n=Un(this.valeur.avatar_kawaii)?.id??null,r=j(this.apercu.couleur),i={...this.apercu,avatar:null,avatar_kawaii:null};return g`<div class="choix-avatar" role="radiogroup" aria-labelledby=${this.etiquette||y}>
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
        ${this.actuel?g`<button
              type="button"
              role="radio"
              class="avatar-choix"
              data-choix="actuel"
              aria-checked=${!n&&t===this.actuel?`true`:`false`}
              @click=${()=>this.surChoisir({avatar:this.actuel,avatar_kawaii:null})}
            >
              <kf-avatar .membre=${{...i,avatar:this.actuel}} .taille=${40}></kf-avatar>${e.avatarActuel}
            </button>`:y}
        <div class="grille-kawaii">
        ${zn.map(e=>{let i=n===e.id;return g`<button
            type="button"
            role="radio"
            class="kawaii-choix"
            data-kawaii=${e.id}
            aria-checked=${i?`true`:`false`}
            aria-label=${Bn(e)}
            title=${Bn(e)}
            style=${A({background:`color-mix(in srgb, ${r} 22%, var(--kf-surface))`,boxShadow:i?`0 0 0 3px ${r}`:`none`})}
            @click=${()=>this.surChoisir({avatar:t,avatar_kawaii:e.id})}
          >
            <img src=${Wn(e.id)??``} alt="" />
            ${i?g`<span class="coche-kawaii" aria-hidden="true" style=${A({background:r})}>✓</span>`:y}
          </button>`})}
        </div>
      </div>
      <span class="aide">${e.kawaiiAide}</span>`}});var al=[`prenom`,`role`,`couleur`,`avatar`,`avatar_kawaii`,`person`,`utilisateur_id`];D(`kf-param-membres`,class extends k{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},personnes:{attribute:!1},destinataires:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_archivage:{state:!0},_refus:{state:!0},_ouverts:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this.utilisateurs=null,this.personnes=null,this.destinataires=null,this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,this._envoi=!1}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._archivage=!1,this._refus=null,this._ouverts=null,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.membres.get(e);this._edition=e,this._form=t?{prenom:t.prenom,role:t.role,couleur:t.couleur,avatar:t.avatar,avatar_kawaii:t.avatar_kawaii??null,person:t.person,utilisateur_id:t.utilisateur_id}:{prenom:``,role:`enfant`,couleur:Hr[[...this.ctx.etat.membres.values()].length%Hr.length],avatar:null,avatar_kawaii:null,person:null,utilisateur_id:null}}async supprimerDirectement(e){this.ouvrir(e),await this._supprimer()}demanderArchivage(e){this.ouvrir(e),this._archivage=!0}async archiverDirectement(e){this.ouvrir(e),await this._archiver()}_maj(e){this._form&&={...this._form,...e}}async _executer(e,t=null){this._envoi=!0,this._global=null,this._refus=null,this._ouverts=null;try{return await e(),!0}catch(e){let n=L(e,al);return this._erreurs=n.champs,this._global=n.global,t&&E(e)===`conflict`&&(this._refus=t),!1}finally{this._envoi=!1}}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;if(!t.prenom.trim()){this._erreurs={prenom:w.parametres.membres.prenomVide};return}if(t.person&&!jr(t.person)){this._erreurs={person:w.parametres.membres.personneTexte};return}let r;if(n===`nouveau`){let e={prenom:t.prenom.trim(),role:t.role,couleur:t.couleur};t.person&&(e.person=t.person),t.avatar_kawaii&&(e.avatar_kawaii=t.avatar_kawaii),t.utilisateur_id&&t.role===`parent`&&(e.utilisateur_id=t.utilisateur_id),r=await this._executer(()=>this.appel(`membre/creer`,e))}else{let e=this.ctx.etat.membres.get(n);if(!e)return;let i=Ur({...e,avatar_kawaii:e.avatar_kawaii??null},{...t,prenom:t.prenom.trim()});if(!Object.keys(i).length){this.ouvrir(null);return}r=await this._executer(()=>this.appel(`membre/modifier`,{membre_id:n,...i}))}r&&this.ouvrir(null)}async _supprimer(){let e=this._edition;e&&e!==`nouveau`&&(this._confirmation=!1,await this._executer(()=>this.appel(`membre/supprimer`,{membre_id:e}),`supprimer`)&&this.ouvrir(null))}async _archiver(){let e=this._edition;e&&e!==`nouveau`&&(this._archivage=!1,await this._executer(()=>this.appel(`membre/archiver`,{membre_id:e,archive:!0}),`archiver`)?this.ouvrir(null):this._refus===`archiver`&&(this._ouverts=Rr(this.ctx.etat,e).map(e=>e.titre)))}_champCompte(e,t){let n=this._form,r=w.parametres.membres;if(n.role===`enfant`)return g`<div class="champ-fiche">
        <span class="etiquette-champ">${r.compte}</span>
        <span class="aide">${r.enfantSansCompte}</span>
        ${n.utilisateur_id?g`<span class="ligne-lien"
              >${r.lieA(this.utilisateurs?.find(e=>e.id===n.utilisateur_id)?.nom??n.utilisateur_id)}
              <button type="button" class="bouton petit" ?disabled=${e} @click=${()=>this._maj({utilisateur_id:null})}>
                ${r.delier}
              </button></span
            >`:y}
      </div>`;let i=Nr(t,this.utilisateurs??[]);return g`<div class="champ-fiche">
      <label for="kf-membre-compte">${r.compte}</label>
      <select
        id="kf-membre-compte"
        class="champ"
        ?disabled=${e||this.utilisateurs===null}
        aria-invalid=${this._erreurs.utilisateur_id?`true`:`false`}
        aria-describedby=${this._erreurs.utilisateur_id?`kf-membre-compte-erreur`:y}
        .value=${N(n.utilisateur_id??``)}
        @change=${e=>this._maj({utilisateur_id:e.target.value||null})}
      >
        <option value="" ?selected=${!n.utilisateur_id}>${r.aucunCompte}</option>
        ${i.map(e=>g`<option value=${e.id} ?disabled=${e.raison!==null} ?selected=${e.id===n.utilisateur_id}>
            ${e.nom}${e.raison?` (${e.raison})`:``}
          </option>`)}
      </select>
      ${this.utilisateurs===null?g`<span class="aide">${w.parametres.chargement}</span>`:y}
      ${R(`kf-membre-compte-erreur`,this._erreurs.utilisateur_id)}
    </div>`}_champPersonne(e,t){let n=this._form,r=w.parametres.membres,i=this._erreurs.person;return this.personnes===null?g`<div class="champ-fiche">
        <label for="kf-membre-personne">${r.personne}</label>
        <input
          id="kf-membre-personne"
          class="champ mono"
          placeholder=${r.personneTexte}
          aria-invalid=${i?`true`:`false`}
          .value=${N(n.person??``)}
          @input=${e=>this._maj({person:e.target.value.trim()||null})}
        />
        ${R(`kf-membre-personne-erreur`,i)}
      </div>`:g`<div class="champ-fiche">
      <label for="kf-membre-personne">${r.personne}</label>
      <select
        id="kf-membre-personne"
        class="champ"
        aria-invalid=${i?`true`:`false`}
        .value=${N(n.person??``)}
        @change=${r=>{let i=r.target.value||null,a=this.personnes?.find(e=>e.entityId===i),o=e||n.role!==`parent`?null:Pr(a,t,this.utilisateurs??[]);this._maj(o?{person:i,utilisateur_id:o}:{person:i})}}
      >
        <option value="" ?selected=${!n.person}>${r.aucune}</option>
        ${this.personnes.map(e=>g`<option value=${e.entityId} ?selected=${e.entityId===n.person}>${e.nom} (${e.entityId})</option>`)}
      </select>
      ${R(`kf-membre-personne-erreur`,i)}
    </div>`}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return y;let n=w.parametres.membres,r=t===`nouveau`?null:this.ctx.etat.membres.get(t)??null,i=r!==null&&r.id===this.ctx.acteur.membreId,a=r?Ir(this.ctx.etat,r.id):!1,o={id:`apercu`,prenom:e.prenom||`?`,role:e.role,couleur:e.couleur,avatar:null,avatar_kawaii:null,person:null,utilisateur_id:null,archive:!1},s=this._refus===`supprimer`&&r!==null&&!i;return g`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?g`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${Wr(this._ouverts)}
            ${s?g`<span class="aide">${n.historiqueAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${()=>this._archivage=!0}>
                    ${w.parametres.archiver}
                  </button>`:y}
          </div>`:y}
      ${i?g`<p class="aide">${n.soiMeme}</p>`:y}
      <div class="champ-fiche">
        <label for="kf-membre-prenom">${n.prenom}</label>
        <input
          id="kf-membre-prenom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.prenom?`true`:`false`}
          aria-describedby=${this._erreurs.prenom?`kf-membre-prenom-erreur`:y}
          .value=${N(e.prenom)}
          @input=${e=>this._maj({prenom:e.target.value})}
        />
        ${R(`kf-membre-prenom-erreur`,this._erreurs.prenom)}
      </div>
      <div class="champ-fiche">
        <span id="kf-membre-lbl-role" class="etiquette-champ">${n.role}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-membre-lbl-role">
          ${[`parent`,`enfant`].map(t=>g`<button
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
        ${R(`kf-membre-role-erreur`,this._erreurs.role)}
      </div>
      ${Gr(`kf-membre-couleur`,e.couleur,e=>this._maj({couleur:e}),this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-membre-lbl-avatar" class="etiquette-champ">${n.avatar}</span>
        <kf-choix-avatar
          etiquette="kf-membre-lbl-avatar"
          .apercu=${o}
          .actuel=${r?.avatar??null}
          .valeur=${{avatar:e.avatar,avatar_kawaii:e.avatar_kawaii}}
          .surChoisir=${e=>this._maj(e)}
        ></kf-choix-avatar>
        ${R(`kf-membre-avatar-erreur`,this._erreurs.avatar_kawaii??this._erreurs.avatar)}
      </div>
      ${this._champPersonne(i,r)} ${this._champCompte(i,r)}
      ${a?g`<p class="aide">${n.historique}</p>`:y}
      ${this._archivage?g`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${n.confirmerArchivage(r?.prenom??``)}
            .libelle=${w.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._archiver()}
            .surAnnuler=${()=>this._archivage=!1}
          ></kf-confirmation-inline>`:this._confirmation?g`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.prenom??``)}
            .libelle=${w.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:g`<div class="boutons">
            ${r?g`<button type="button" class="bouton texte-erreur" ?disabled=${i||this._envoi||!this.ctx.actif} title=${i?n.soiMeme:``} @click=${()=>this._confirmation=!0}>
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
                </button>`:y}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${w.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${w.parametres.enregistrer}</button>
          </div>`}
    </form>`}_telephones(e){if(e.role!==`parent`||this.destinataires===null)return y;let t=this.destinataires.find(t=>t.membre_id===e.id)?.cibles.length??0,n=w.parametres.membres;return g`<span class="notif-membre">${t?n.telephones(t):n.aucunTelephone}</span>`}render(){let e=w.parametres.membres,t=ta(this.ctx.etat),n=this.ctx.panneaux,r=`param:membres`,i=()=>{Kc(this.ctx,r,this._edition!==null)&&this.ouvrir(`nouveau`)},a=g`${this._edition===`nouveau`?g`<div class="ligne-param ouverte"><strong>${e.nouveau}</strong></div>${this._formulaire()}`:y}
      ${t.map(t=>g`<div class="ligne-param" data-membre=${t.id}>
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
          ${this._edition===t.id?this._formulaire():y}`)}`;return g`<section class="carte-param${K(n,r)}" aria-labelledby="kf-param-membres">
      ${q(n,{id:r,classe:`tete-param`,titreId:`kf-param-membres`,titre:e.titre,nombre:g`<span class="nombre">${t.length}</span>`,resume:t.map(e=>e.prenom).join(`, `),actions:g`<button type="button" class="bouton petit" ?disabled=${this._envoi||!this.ctx.actif} @click=${i}>${e.ajouter}</button>`})}
      ${J(n,r,a)}
    </section>`}});function ol(e){return`notifier_${e}`}function sl(e,t){return e.etat.reglages[ol(t)]!==!1}D(`kf-param-notifications`,class extends k{static properties={ctx:{attribute:!1},destinataires:{attribute:!1},erreurDestinataires:{type:Boolean},_erreurs:{state:!0},_tests:{state:!0}};appel=()=>Promise.resolve();tester=()=>Promise.resolve({envoyees:[],erreurs:[]});constructor(){super(),this.destinataires=null,this.erreurDestinataires=!1,this._erreurs={},this._tests={}}async _envoyer(e,t,n){this._erreurs={...this._erreurs,[e]:void 0};try{await this.appel(t,n)}catch(t){this._erreurs={...this._erreurs,[e]:L(t,[]).global??``},this.requestUpdate()}}_basculerFamille(e){let t=ol(e);this._envoyer(t,`reglages/modifier`,{[t]:!sl(this.ctx,e)})}_basculerParent(e,t){let n=new Set(e.notifications_coupees??[]);n.has(t)?n.delete(t):n.add(t),this._envoyer(e.id,`membre/modifier`,{membre_id:e.id,notifications_coupees:oi.filter(e=>n.has(e))})}async _tester(e){let t=w.parametres.notifications;if(this._tests[e.id]?.envoi)return;this._tests={...this._tests,[e.id]:{envoi:!0,message:null,erreur:!1}};let n;try{let r=await this.tester(e.id);n=r.erreurs.length?{envoi:!1,message:t.testErreur(r.erreurs.map(e=>`${e.service} (${e.message})`).join(`, `)),erreur:!0}:{envoi:!1,message:t.testEnvoye(r.envoyees.length),erreur:!1}}catch(e){n={envoi:!1,message:L(e,[]).global,erreur:!0}}this._tests={...this._tests,[e.id]:n}}_famille(){let e=w.parametres.notifications;return oi.map(t=>{let n=sl(this.ctx,t),{libelle:r,aide:i}=e.types[t],a=this._erreurs[ol(t)];return g`<div class="ligne-option" data-notifier=${t}>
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
        ${a?g`<span class="erreur-champ">${a}</span>`:y}
      </div>`})}_telephones(e){let t=w.parametres.notifications;if(this.erreurDestinataires)return g`<span class="aide">${t.erreurLecture}</span>`;if(this.destinataires===null)return g`<span class="aide">${t.chargement}</span>`;let n=this.destinataires.find(t=>t.membre_id===e.id)?.cibles??[];return n.length?g`<span class="aide telephones" title=${n.map(e=>e.lien?e.service:`${e.service} (${t.sansLien})`).join(`
`)}>${t.telephones(n.length)}</span>`:g`<span class="aide aucun-telephone">${t.aucunTelephone}</span>`}_parent(e){let t=w.parametres.notifications,n=new Set(e.notifications_coupees??[]),r=this.destinataires?.find(t=>t.membre_id===e.id)?.cibles??[],i=this._tests[e.id],a=this._erreurs[e.id];return g`<div class="ligne-notif-parent" data-parent=${e.id}>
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
        ${oi.map(r=>{let i=sl(this.ctx,r),a=t.types[r].court;return g`<button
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
            ${i?y:g`<span class="aide">${t.coupeFamille}</span>`}
          </button>`})}
      </div>
      ${i?.message?g`<span class=${i.erreur?`erreur-champ resultat-test`:`aide resultat-test`} role="status"
            >${i.message}</span
          >`:y}
      ${a?g`<span class="erreur-champ">${a}</span>`:y}
    </div>`}render(){let e=w.parametres.notifications,t=[...this.ctx.etat.membres.values()].filter(e=>e.role===`parent`&&!e.archive),n=this.ctx.panneaux,r=`param:notifications`,i=g`<span class="etiquette-champ">${e.famille}</span>
      ${this._famille()}
      <span class="etiquette-champ">${e.parents}</span>
      ${t.length?t.map(e=>this._parent(e)):g`<span class="aide">${e.aucunParent}</span>`}`;return g`<section
      class="carte-param notifications-parents${K(n,r)}"
      aria-labelledby="kf-param-notifications"
    >
      ${q(n,{id:r,classe:`tete-param`,titreId:`kf-param-notifications`,titre:e.titre,mention:e.companion,resume:w.panneaux.parents(t.length),erreur:this.erreurDestinataires})}
      ${J(n,r,i)}
    </section>`}});var cl=(e,t,n)=>{let r=/* @__PURE__ */ new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},X=Fn(class extends In{constructor(e){if(super(e),e.type!==Pn.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=dr(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=cr(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=cr(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=cr(i[d],a[m]),sr(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=cr(i[f],a[p]),sr(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=cl(o,p,m),u=cl(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=sr(e,i[d]);cr(t,a[p]),c[p]=t}else c[p]=cr(n,a[p]),sr(e,i[d],n),i[t]=null;p++}else fr(i[f]),f--}else fr(i[d]),d++;for(;p<=m;){let t=sr(e,c[m+1]);cr(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&fr(e)}return this.ut=o,ur(e,c),v}});function ll(e){return e?.envie_proposee}async function ul(e,t){return ll(await e(`envie_proposee/creer`,{...t}))}async function dl(e,t,n,r){return ll(await e(`envie_proposee/modifier`,{envie_proposee_id:t,version:n,...r}))}async function fl(e,t,n,r=!0){return ll(await e(`envie_proposee/archiver`,{envie_proposee_id:t,version:n,archive:r}))}async function pl(e,t){return(await e(`envie_proposee/ordonner`,{ids:[...t]}))?.envies_proposees??[]}var ml=[{id:`histoire`,picto:`📖`},{id:`dessert`,picto:`🍨`},{id:`film`,picto:`🎬`},{id:`parc`,picto:`🛝`},{id:`gouter`,picto:`🧁`},{id:`jeu_video`,picto:`🎮`},{id:`pizza`,picto:`🍕`},{id:`copine`,picto:`🧸`}];function hl(e){return w.donnees.envies[e.id]}var gl=`quotidien`;function _l(e){return Number.isFinite(e)?Math.min(50,Math.max(1,Math.round(e))):1}function vl(e,t){return!e.archive&&(e.pour===`tous`||e.enfants.includes(t))}function yl(e,t){return e.ordre===t.ordre?e.cree_le===t.cree_le?e.id<t.id?-1:+(e.id>t.id):e.cree_le<t.cree_le?-1:1:e.ordre-t.ordre}var bl=yl;function xl(e,t){return e.prix===t.prix?yl(e,t):e.prix-t.prix}function Sl(e){return[...e.enviesProposees?.values()??[]].filter(e=>!e.archive).sort(bl)}function Cl(e){return Sl(e).sort(xl)}function wl(e,t){return[...e.enviesProposees?.values()??[]].filter(e=>vl(e,t)).sort(xl)}function Tl(e,t,n){for(let r of e.tickets.values())if(!r.archive_le&&r.envie?.etat===`reservee`&&r.envie.membre===t&&r.envie.proposee===n)return r}function El(e,t){return Math.min(e.reglages.prix_envie,...wl(e,t).map(e=>e.prix))}function Dl(e,t){let n=V(t);return e.pour===`tous`?n:n.filter(t=>e.enfants.includes(t.id))}function Ol(e,t){let n=w.parametres.envies;return e.pour===`tous`?n.tous:n.seulement(Dl(e,t).map(e=>e.prenom))}function kl(e){return V(e).map(t=>{let n=wl(e,t.id).map(e=>e.prix);return{prenom:t.prenom,nombre:n.length,min:n.length?Math.min(...n):0,max:n.length?Math.max(...n):0}})}function Al(e){return w.parametres.envies.resume(kl(e))}function jl(e){let t=new Set(Sl(e).map(e=>e.titre.trim().toLocaleLowerCase())),n=ml.filter(e=>!t.has(hl(e).trim().toLocaleLowerCase()));return{libres:n,deja:ml.length-n.length}}var Ml=`🎁`;function Nl(e){return{titre:``,picto:Ml,prix:_l(e.reglages.prix_envie),pour:`tous`,enfants:V(e).map(e=>e.id),une_seule_fois:!1}}function Pl(e,t){return{titre:e.titre,picto:e.picto,prix:_l(e.prix),pour:e.pour,enfants:e.pour===`tous`?V(t).map(e=>e.id):[...e.enfants],une_seule_fois:e.une_seule_fois}}function Fl(e,t){return V(t).map(e=>e.id).filter(t=>e.enfants.includes(t))}function Il(e,t){return e.pour===`certains`&&Fl(e,t).length===0}function Ll(e,t){return{titre:e.titre.trim().slice(0,100),picto:e.picto,prix:_l(e.prix),pour:e.pour,enfants:e.pour===`tous`?[]:Fl(e,t),une_seule_fois:e.une_seule_fois}}function Rl(e,t){let n={};return t.titre!==e.titre&&(n.titre=t.titre),t.picto!==e.picto&&(n.picto=t.picto),t.prix!==e.prix&&(n.prix=t.prix),t.une_seule_fois!==e.une_seule_fois&&(n.une_seule_fois=t.une_seule_fois),t.pour===e.pour&&t.enfants.length===e.enfants.length&&t.enfants.every(t=>e.enfants.includes(t))||(n.pour=t.pour,n.enfants=t.enfants),n}function zl(){try{return typeof matchMedia==`function`&&matchMedia(`(prefers-reduced-motion: reduce)`).matches}catch{return!1}}function Bl(e,t){let n=0;for(let r of t)e>r&&(n+=1);return n}var Vl=class{_lignes;_surChange;_surLacher;_de=-1;_milieux=[];_vers=-1;_pointeur=null;_poignee=null;constructor(e,t,n){this._lignes=e,this._surChange=t,this._surLacher=n}commencer(e,t){if(e.button!==0||this._pointeur!==null)return;let n=this._lignes();this._de=t,this._vers=t,this._milieux=n.filter((e,n)=>n!==t).map(e=>{let t=e.getBoundingClientRect();return t.top+t.height/2}),this._pointeur=e.pointerId,this._poignee=e.currentTarget;try{this._poignee.setPointerCapture?.(e.pointerId)}catch{}this._poignee.addEventListener(`pointermove`,this._bouger),this._poignee.addEventListener(`pointerup`,this._lacher),this._poignee.addEventListener(`pointercancel`,this._annuler),this._poignee.addEventListener(`keydown`,this._echap),e.preventDefault(),this._surChange({de:this._de,vers:this._vers})}_bouger=e=>{if(e.pointerId!==this._pointeur)return;let t=Bl(e.clientY,this._milieux);t!==this._vers&&(this._vers=t,this._surChange({de:this._de,vers:t}))};_lacher=e=>{if(e.pointerId!==this._pointeur)return;let{_de:t,_vers:n}=this;this._finir(),t!==n&&this._surLacher(t,n)};_annuler=()=>{this._finir()};_echap=e=>{e.key===`Escape`&&this._finir()};_finir(){let e=this._poignee;e&&(e.removeEventListener(`pointermove`,this._bouger),e.removeEventListener(`pointerup`,this._lacher),e.removeEventListener(`pointercancel`,this._annuler),e.removeEventListener(`keydown`,this._echap)),this._poignee=null,this._pointeur=null,this._de=-1,this._vers=-1,this._surChange(null)}},Hl={"📖":`#e9e7fd`,"🍨":`#fdebd3`,"🎬":`#fde2ea`,"🛝":`#e3f4d4`,"🌳":`#e3f4d4`,"🧁":`#fff1c2`,"🌙":`#f3e8ff`,"🏊":`#d9f3f8`,"🎮":`#e0f2fe`,"🍕":`#fde7d9`,"🧸":`#fce7f3`,"🎨":`#fef3c7`,"🚲":`#dcfce7`},Ul=[`#e9e7fd`,`#fdebd3`,`#fde2ea`,`#e3f4d4`,`#fff1c2`,`#d9f3f8`,`#f3e8ff`,`#fce7f3`];function Wl(e){let t=Hl[e];if(t)return t;let n=0;for(let t of e)n=(n+(t.codePointAt(0)??0))%9973;return Ul[n%Ul.length]}function Gl(e,t,n=``){let r=M(e)===`mdi`;return g`<span
    class="picto-envie ${n}"
    aria-hidden="true"
    style=${A({width:`${t}px`,height:`${t}px`,fontSize:`${Math.round(t*.6)}px`,background:`color-mix(in srgb, ${Wl(e)} 85%, var(--kf-surface, #fff))`})}
    >${r?g`<kf-icone .icone=${e} .repli=${`•`}></kf-icone>`:e}</span
  >`}var Kl=[`titre`,`picto`,`prix`,`pour`,`enfants`],ql=0;D(`kf-formulaire-envie`,class extends k{static properties={ctx:{attribute:!1},envie:{attribute:!1},initial:{attribute:!1},compact:{type:Boolean},_brouillon:{state:!0},_pictoOuvert:{state:!0},_envoi:{state:!0},_erreurs:{state:!0},_global:{state:!0}};appel=()=>Promise.resolve();surEnregistre=()=>void 0;surAnnuler=()=>void 0;_id=`kf-envie-${++ql}`;constructor(){super(),this.envie=null,this.compact=!1,this._brouillon=null,this._pictoOuvert=!1,this._envoi=!1,this._erreurs={},this._global=null}willUpdate(e){super.willUpdate(e),e.has(`initial`)&&e.get(`initial`)!==void 0&&(this._brouillon=null,this._erreurs={},this._global=null,this._pictoOuvert=!1)}get brouillon(){return this._brouillon??this.initial}_maj(e){this._brouillon={...this.brouillon,...e};for(let t of Object.keys(e))this._erreurs[t]&&(this._erreurs={...this._erreurs,[t]:``})}_basculerEnfant(e){let t=this.brouillon;this._maj({enfants:t.enfants.includes(e)?t.enfants.filter(t=>t!==e):[...t.enfants,e]})}async _enregistrer(e){e.preventDefault();let{etat:t}=this.ctx,n=this.brouillon;if(this._envoi||!this.ctx.actif||Il(n,t))return;let r=Ll(n,t);if(!r.titre)this._erreurs={...this._erreurs,titre:w.parametres.envies.titreObligatoire},this.querySelector(`#${this._id}-titre`)?.focus();else{this._envoi=!0,this._global=null,this._erreurs={};try{if(this.envie){let e=Rl(this.envie,r);if(!Object.keys(e).length){this.surAnnuler();return}this.surEnregistre(await dl(this.appel,this.envie.id,this.envie.version,e),!1)}else this.surEnregistre(await ul(this.appel,r),!0)}catch(e){let t=L(e,Kl);this._erreurs=t.champs,this._global=t.global}finally{this._envoi=!1}}}_idees(){let e=w.parametres.envies,{libres:t,deja:n}=jl(this.ctx.etat);if(!t.length&&!n)return y;let r=this.brouillon;return g`<div class="idees-envie" role="group" aria-label=${e.idees}>
      <span class="liste-idees">
        <span class="prefixe-idees">${e.ideesPrefixe}</span>
        ${t.map(e=>{let t=hl(e);return g`<button
            type="button"
            class="idee-envie"
            data-idee=${e.id}
            aria-pressed=${r.titre===t?`true`:`false`}
            @click=${()=>this._maj({titre:t,picto:e.picto})}
          >
            <span aria-hidden="true">${e.picto}</span>${t}
          </button>`})}
        ${n?g`<span class="aide deja-la">${e.dejaLa(n)}</span>`:y}
      </span>
    </div>`}_pourQui(){let e=w.parametres.envies,t=this.brouillon,n=[[`tous`,e.tous],[`certains`,e.certains]];return g`<div class="champ-envie pour-qui">
      <span class="etiquette-champ" id="${this._id}-cible">${e.pourQui}</span>
      <span class="segment-fiche choix-pour" role="radiogroup" aria-labelledby="${this._id}-cible">
        ${n.map(([e,n])=>g`<button
            type="button"
            role="radio"
            data-pour=${e}
            aria-checked=${t.pour===e?`true`:`false`}
            @click=${()=>this._maj({pour:e})}
          >
            ${n}
          </button>`)}
      </span>
      ${t.pour===`certains`?g`<span class="enfants-envie" role="group" aria-labelledby="${this._id}-cible">
            ${V(this.ctx.etat).map(e=>g`<button
                type="button"
                class="enfant-envie"
                data-membre=${e.id}
                aria-pressed=${t.enfants.includes(e.id)?`true`:`false`}
                @click=${()=>this._basculerEnfant(e.id)}
              >
                <kf-avatar .membre=${e} .taille=${28}></kf-avatar>${e.prenom}
              </button>`)}
          </span>`:y}
      ${this._erreurs.enfants||this._erreurs.pour?g`<span class="erreur-champ">${this._erreurs.enfants||this._erreurs.pour}</span>`:y}
    </div>`}_libelleBouton(){let e=w.parametres.envies,{etat:t}=this.ctx,n=this.brouillon;if(Il(n,t))return e.auMoinsUn;if(this.envie)return e.enregistrer;let r=_l(n.prix);if(!this.compact)return e.boutonAjouter(r);let i=n.pour===`tous`?null:Fl(n,t).map(e=>t.membres.get(e)?.prenom??e);return w.enviesParents.ajouterPour(r,i)}render(){let e=w.parametres.envies,t=this.brouillon,{etat:n,actif:r}=this.ctx,i=_l(t.prix),a=Il(t,n);return g`<form
      class="formulaire-envie ${this.compact?`compact`:``}"
      aria-labelledby="${this._id}-titre-form"
      @submit=${e=>void this._enregistrer(e)}
    >
      <h3 id="${this._id}-titre-form" class=${this.compact?`visuellement-cache`:``}>
        ${this.envie?e.modifier(this.envie.titre):e.nouvelle}
      </h3>
      ${this._global?g`<div class="bandeau erreur" role="alert">${this._global}</div>`:y}
      ${this.envie?y:this._idees()}
      <div class="ligne-picto-titre">
        <div class="champ-envie champ-picto-envie">
          <span class="etiquette-champ" aria-hidden="true">${e.pictoLibelle}</span>
          <button
            type="button"
            class="bouton-picto-envie"
            aria-label=${e.picto(t.picto)}
            aria-expanded=${this._pictoOuvert?`true`:`false`}
            @click=${()=>this._pictoOuvert=!this._pictoOuvert}
          >
            ${Gl(t.picto,48)}
          </button>
        </div>
        <label class="champ-envie champ-titre-envie">
          <span class="etiquette-champ">${this.compact?e.champTitreCourt:e.champTitre}</span>
          <input
            id="${this._id}-titre"
            class="champ"
            name="titre-envie"
            maxlength=${100}
            placeholder=${e.exemple}
            aria-invalid=${this._erreurs.titre?`true`:`false`}
            .value=${N(t.titre)}
            @input=${e=>this._maj({titre:e.target.value})}
          />
          ${this._erreurs.titre?g`<span class="erreur-champ">${this._erreurs.titre}</span>`:y}
        </label>
      </div>
      ${this._pictoOuvert?g`<kf-selecteur-picto
            .valeur=${t.picto}
            .origine=${this.envie?.picto??null}
            .erreur=${this._erreurs.picto??``}
            .surChoisir=${e=>{e&&this._maj({picto:e}),this._pictoOuvert=!1}}
          ></kf-selecteur-picto>`:this._erreurs.picto?g`<span class="erreur-champ">${this._erreurs.picto}</span>`:y}
      <div class="ligne-prix-pour">
        <div class="champ-envie prix-envie-form" role="group" aria-labelledby="${this._id}-prix">
          <span class="etiquette-champ" id="${this._id}-prix">${this.compact?e.champPrixCourt:e.champPrix}</span>
          <span class="stepper-prix">
            <button
              type="button"
              class="bouton-icone"
              aria-label=${w.parametres.options.moinsCher}
              ?disabled=${i<=1}
              @click=${()=>this._maj({prix:_l(i-1)})}
            >
              −
            </button>
            <output class="valeur-prix" aria-live="polite">${w.parametres.options.prixEtoiles(i)}</output>
            <button
              type="button"
              class="bouton-icone"
              aria-label=${w.parametres.options.plusCher}
              ?disabled=${i>=50}
              @click=${()=>this._maj({prix:_l(i+1)})}
            >
              +
            </button>
          </span>
          ${this._erreurs.prix?g`<span class="erreur-champ">${this._erreurs.prix}</span>`:y}
        </div>
        ${this._pourQui()}
      </div>
      <label class="case-une-fois">
        <input
          type="checkbox"
          name="une-seule-fois"
          .checked=${N(t.une_seule_fois)}
          @change=${e=>this._maj({une_seule_fois:e.target.checked})}
        />
        <span class="texte-une-fois"
          ><strong>${e.uneSeuleFois}</strong><span class="aide">${e.uneSeuleFoisAide}</span></span
        >
      </label>
      <div class="boutons-envie">
        <button type="submit" class="bouton primaire enregistrer-envie" ?disabled=${a||this._envoi||!r}>
          ${this._envoi?e.envoi:this._libelleBouton()}
        </button>
        <button type="button" class="bouton annuler-envie" @click=${()=>this.surAnnuler()}>${e.fermer}</button>
      </div>
    </form>`}});var Jl=`nouvelle`;D(`kf-param-envies`,class extends k{static properties={ctx:{attribute:!1},_ouvert:{state:!0},_initial:{state:!0},_glisse:{state:!0},_ordre:{state:!0},_annonce:{state:!0},_statut:{state:!0},_erreur:{state:!0},_prixEnvoye:{state:!0}};appel=()=>Promise.resolve();_glisser=new Vl(()=>[...this.querySelectorAll(`.liste-param-envies > li`)],e=>this._glisse=e,(e,t)=>void this._ordonner(e,t));constructor(){super(),this._ouvert=null,this._initial=null,this._glisse=null,this._ordre=null,this._annonce=``,this._statut=null,this._erreur=null,this._prixEnvoye=/* @__PURE__ */ new Map}ouvrir(e=Jl){let t=this.ctx.etat;if(e===Jl)this._initial=Nl(t);else{let n=t.enviesProposees?.get(e);if(!n||n.archive)return;this._initial=Pl(n,t)}this._ouvert=e,this._statut=null,this.updateComplete.then(()=>{let e=this.querySelector(`kf-formulaire-envie`);e?.scrollIntoView?.({block:`nearest`,behavior:zl()?`auto`:`smooth`}),e?.querySelector(`input[name=titre-envie]`)?.focus()})}_fermer(){this._ouvert=null,this._initial=null}_actives(){let e=Sl(this.ctx.etat);if(!this._ordre)return e;let t=new Map(e.map(e=>[e.id,e])),n=this._ordre.map(e=>t.get(e)).filter(e=>!!e);return n.length===e.length?n:e}async _executer(e){this._erreur=null;try{return await e(),!0}catch(e){return this._erreur=Pt(e)??w.erreurs.inattendue,!1}}async _ordonner(e,t){let n=on(this._actives().map(e=>e.id),e,t);this._ordre=n;let r=this._statut,i=await this._executer(()=>pl(this.appel,n));this._ordre=null,i&&r?.retiree&&this._statut===r&&(this._statut=null)}_clavier(e,t,n){let r=e.key===`ArrowUp`?-1:+(e.key===`ArrowDown`);if(!r)return;e.preventDefault();let i=this._actives().length,a=t+r;a<0||a>=i||(this._annonce=w.parametres.envies.position(n.titre,a+1,i),this._ordonner(t,a),this.updateComplete.then(()=>this.querySelector(`[data-envie="${n.id}"] .poignee-envie`)?.focus()))}_prixEnCours(e){let t=this._prixEnvoye.get(e.id);return t!==void 0&&e.version<=t}_oublierPrix(e){if(!this._prixEnvoye.has(e))return;let t=new Map(this._prixEnvoye);t.delete(e),this._prixEnvoye=t}async _changerPrix(e,t){let n=_l(t);n!==e.prix&&this.ctx.actif&&!this._prixEnCours(e)&&(this._prixEnvoye=new Map(this._prixEnvoye).set(e.id,e.version),await this._executer(()=>dl(this.appel,e.id,e.version,{prix:n}))||this._oublierPrix(e.id))}async _retirer(e){if(!this.ctx.actif)return;let t=null;if(!await this._executer(async()=>{t=await fl(this.appel,e.id,e.version,!0)}))return;this._ouvert===e.id&&this._fermer();let n=e.titre;this._statut={texte:()=>w.parametres.envies.retiree(n),retiree:t??e}}async _annulerRetrait(){let e=this._statut?.retiree;if(!e)return;let t=this.ctx.etat.enviesProposees?.get(e.id)??e,n=Math.max(t.version,e.version);await this._executer(()=>fl(this.appel,e.id,n,!1))&&(this._statut=null)}_enregistree(e,t){let n=w.parametres.envies,r=e.titre,i=e.prix;this._fermer(),this._statut={texte:()=>t?n.ajoutee(r,i):n.enregistree(r),retiree:null}}_ligne(e,t){let n=w.parametres.envies,{etat:r,actif:i}=this.ctx,a=this._glisse&&t===this._glisse.de,o=e.pour===`certains`?Dl(e,r):[],s=this._prixEnCours(e);return g`<li
      class="ligne-param-envie ${this._ouvert===e.id?`courante`:``} ${a?`glissee`:``}"
      data-envie=${e.id}
    >
      <button
        type="button"
        class="poignee-envie"
        title=${n.glisser}
        aria-label=${n.poignee(e.titre)}
        ?disabled=${!i}
        @pointerdown=${e=>this._glisser.commencer(e,t)}
        @keydown=${n=>this._clavier(n,t,e)}
      >
        <svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true">
          ${[3,9,15].map(e=>_`<circle cx="3" cy=${e} r="1.6" fill="currentColor"></circle>
              <circle cx="9" cy=${e} r="1.6" fill="currentColor"></circle>`)}
        </svg>
      </button>
      <button
        type="button"
        class="modifier-envie"
        aria-label=${n.modifier(e.titre)}
        aria-current=${this._ouvert===e.id?`true`:`false`}
        @click=${()=>this.ouvrir(e.id)}
      >
        ${Gl(e.picto,36)}
        <span class="textes-envie">
          <span class="titre-envie-param">${e.titre}</span>
          <span class="cible-envie">
            ${o.map(e=>g`<kf-avatar .membre=${e} .taille=${20}></kf-avatar>`)}
            <span>${Ol(e,r)}</span>
            ${e.une_seule_fois?g`<span class="etiquette-une-fois">${n.uneSeuleFoisCourt}</span>`:y}
          </span>
        </span>
      </button>
      <span class="prix-ligne-envie" role="group" aria-label=${n.prix(e.prix)} aria-busy=${s?`true`:`false`}>
        <button
          type="button"
          class="bouton-icone moins-cher"
          aria-label=${n.moinsCher(e.titre)}
          aria-disabled=${s?`true`:`false`}
          ?disabled=${!i||e.prix<=1}
          @click=${()=>void this._changerPrix(e,e.prix-1)}
        >
          −
        </button>
        <span class="valeur-prix-envie" aria-hidden="true">${e.prix}${H(16)}</span>
        <button
          type="button"
          class="bouton-icone plus-cher"
          aria-label=${n.plusCher(e.titre)}
          aria-disabled=${s?`true`:`false`}
          ?disabled=${!i||e.prix>=50}
          @click=${()=>void this._changerPrix(e,e.prix+1)}
        >
          +
        </button>
      </span>
      <button
        type="button"
        class="bouton petit retirer-envie"
        aria-label=${n.retirer(e.titre)}
        ?disabled=${!i}
        @click=${()=>void this._retirer(e)}
      >
        ${n.retirerCourt}
      </button>
    </li>`}_liste(e){let t=this._glisse,n=t?on(e,t.de,t.vers):e;return g`<ul class="liste-param-envies" aria-label=${w.parametres.envies.liste}>
      ${X(n,e=>e.id,t=>this._ligne(t,e.indexOf(t)))}
    </ul>`}render(){let e=w.parametres.envies,{etat:t,actif:n}=this.ctx;if(!t.enviesProposees)return y;let r=this._actives(),i=this._ouvert&&this._ouvert!==Jl?t.enviesProposees.get(this._ouvert)??null:null,a=this._ouvert===Jl||i!==null&&!i.archive;return g`<section class="param-envies" aria-labelledby="kf-titre-param-envies">
      <div class="tete-param-envies">
        <h3 id="kf-titre-param-envies">${e.titre}</h3>
        <span class="compte-envies">${r.length?e.nombre(r.length):e.vide}</span>
      </div>
      <p class="aide">${e.aide}</p>
      ${this._erreur?g`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:y}
      ${r.length?g`${this._liste(r)}
            <p class="resume-envies">${Al(t)}</p>`:g`<p class="aide liste-vide-envies">${e.listeVide(t.reglages.prix_envie)}</p>`}
      ${this._statut?g`<div class="statut-envies" role="status">
            <span>${this._statut.texte()}</span>
            ${this._statut.retiree?g`<button type="button" class="bouton petit annuler-retrait" ?disabled=${!n} @click=${()=>void this._annulerRetrait()}>
                  ${e.annuler}
                </button>`:y}
          </div>`:y}
      ${a&&this._initial?g`<kf-formulaire-envie
            .ctx=${this.ctx}
            .envie=${i}
            .initial=${this._initial}
            .appel=${this.appel}
            .surEnregistre=${(e,t)=>this._enregistree(e,t)}
            .surAnnuler=${()=>this._fermer()}
          ></kf-formulaire-envie>`:g`<button type="button" class="ajouter-envie" ?disabled=${!n} @click=${()=>this.ouvrir()}>
            + ${e.ajouter}
          </button>`}
      <div class="visuellement-cache" aria-live="polite">${this._annonce}</div>
    </section>`}});var Yl=``;D(`kf-param-limite-envies`,class extends k{static properties={ctx:{attribute:!1},_envoi:{state:!0},_erreur:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._envoi=/* @__PURE__ */ new Set,this._erreur=null}updated(){for(let e of this.querySelectorAll(`select[data-valeur]`))this._envoi.has(e.dataset.cle??``)||(e.value=e.dataset.valeur??``)}async _choisir(e,t){if(this._envoi.has(e))return;let n=t===`famille`||t===`aucune`?t:Number(t);this._envoi=/* @__PURE__ */ new Set([...this._envoi,e]),this._erreur=null;try{e===Yl?await this.appel(`reglages/modifier`,{limite_envies_jour:n}):await this.appel(`membre/modifier`,{membre_id:e,limite_envies_jour:n})}catch(e){this._erreur=L(e,[]).global??``}finally{let t=new Set(this._envoi);t.delete(e),this._envoi=t}}_liste(e,t,n,r){let i=w.parametres.limiteEnvies,a=Array.from({length:10},(e,t)=>t+1);typeof t==`number`&&!a.includes(t)&&a.push(t);let o=[...r===null?[]:[{valeur:`famille`,texte:i.commeFamille(r)}],{valeur:`aucune`,texte:i.aucune},...a.map(e=>({valeur:e,texte:i.parJour(e)}))];return g`<select
      class="champ choix-limite"
      data-cle=${e}
      data-valeur=${String(t)}
      aria-label=${n}
      ?disabled=${!this.ctx.actif||this._envoi.has(e)}
      @change=${t=>void this._choisir(e,t.target.value)}
    >
      ${o.map(e=>g`<option value=${String(e.valeur)} ?selected=${e.valeur===t}>${e.texte}</option>`)}
    </select>`}render(){let e=w.parametres.limiteEnvies,t=this.ctx.etat.reglages.limite_envies_jour??`aucune`,n=V(this.ctx.etat),r=e=>e.limite_envies_jour??`famille`,i=e=>{let n=r(e);return n===`famille`?t:n};return g`<div class="param-verification param-limite-envies" data-reglage="limite_envies_jour">
      <div class="ligne-limite">
        <h3 id="kf-titre-limite-envies">${e.titre}</h3>
        ${this._liste(Yl,t,e.titre,null)}
      </div>
      <p class="aide">${e.aide}</p>
      ${n.length?g`<h4 id="kf-titre-limite-enfants">${e.parEnfant}</h4>
            <div class="limites-enfants" role="group" aria-labelledby="kf-titre-limite-enfants">
              ${n.map(n=>g`<div class="ligne-limite" data-membre=${n.id}>
                  <span class="enfant-limite"><kf-avatar .membre=${n} .taille=${40}></kf-avatar><strong>${n.prenom}</strong></span>
                  ${this._liste(n.id,r(n),e.pour(n.prenom),t)}
                </div>`)}
            </div>`:y}
      ${this._erreur?g`<p class="erreur-champ" role="alert">${this._erreur}</p>`:y}
      ${n.length?g`<div class="en-clair-limite" role="note" aria-labelledby="kf-en-clair-limite">
            <strong id="kf-en-clair-limite">${e.enClair}</strong>
            ${n.map(t=>g`<p>${e.clair(t.prenom,i(t))}</p>`)}
          </div>`:y}
      <p class="aide bloquer-envies">${e.bloquer}</p>
    </div>`}});var Xl=g`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
</svg>`;D(`kf-param-verification`,class extends k{static properties={ctx:{attribute:!1},_envoi:{state:!0},_erreur:{state:!0},_garde:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this._envoi=/* @__PURE__ */ new Set,this._erreur=null,this._garde=null}async _basculer(e){if(this._envoi.has(e.id))return;let t=e.coups_de_main_a_verifier===!0,n=Es(this.ctx.etat.tickets.values(),e.id);this._envoi=/* @__PURE__ */ new Set([...this._envoi,e.id]),this._erreur=null;try{await this.appel(`membre/modifier`,{membre_id:e.id,coups_de_main_a_verifier:!t}),this._garde=t&&n>0?{prenom:e.prenom,n}:null}catch(e){this._erreur=L(e,[]).global??``}finally{let t=new Set(this._envoi);t.delete(e.id),this._envoi=t}}_case(e){let t=w.parametres.verification,n=e.coups_de_main_a_verifier===!0,r=Es(this.ctx.etat.tickets.values(),e.id);return g`<button
      type="button"
      role="checkbox"
      class="case-verification ${n?`cochee`:``}"
      data-membre=${e.id}
      aria-checked=${n?`true`:`false`}
      aria-describedby=${`kf-effet-verif-${e.id}`}
      ?disabled=${!this.ctx.actif||this._envoi.has(e.id)}
      @click=${()=>void this._basculer(e)}
    >
      <span class="boite-case" aria-hidden="true">${n?Xl:y}</span>
      <kf-avatar .membre=${e} .taille=${40}></kf-avatar>
      <span class="nom-case">
        <strong>${e.prenom}</strong>
        <span class="effet-case" id=${`kf-effet-verif-${e.id}`}>${n?t.effetOui:t.effetNon}</span>
      </span>
      ${r>0?g`<span class="pastille-en-attente" title=${t.enAttenteLong(r)}
            >${W(18)}${t.enAttente(r)}<span class="visuellement-cache">, ${t.enAttenteLong(r)}</span></span
          >`:y}
    </button>`}_enClair(e){let t=w.parametres.verification,n=e.filter(e=>e.coups_de_main_a_verifier===!0).map(e=>e.prenom),r=e.filter(e=>e.coups_de_main_a_verifier!==!0).map(e=>e.prenom);return g`<div class="en-clair-verification" role="note" aria-labelledby="kf-en-clair-verif">
      <strong id="kf-en-clair-verif">${t.enClair}</strong>
      ${n.length?g`<p>${t.clairOui(n)}</p>`:y}
      ${r.length?g`<p>${t.clairNon(r)}</p>`:y}
      <p>${t.clairOu}</p>
    </div>`}render(){let e=w.parametres.verification,t=V(this.ctx.etat);return g`<div class="param-verification" data-reglage="coups_de_main_a_verifier">
      <div class="tete-verification">
        <h3 id="kf-titre-verification">${e.titre}</h3>
        <span class="tag-nouveau">${e.nouveau}</span>
      </div>
      <p class="aide">${e.aide}</p>
      ${t.length?g`<div class="cases-verification" role="group" aria-labelledby="kf-titre-verification">
            ${t.map(e=>this._case(e))}
          </div>`:g`<p class="aide">${e.aucunEnfant}</p>`}
      <p class="garde-verification" role="status">${this._garde?e.garde(this._garde.prenom,this._garde.n):y}</p>
      ${this._erreur?g`<p class="erreur-champ" role="alert">${this._erreur}</p>`:y}
      <p class="aide regle-verification">${e.regle}</p>
      ${t.length?this._enClair(t):y}
    </div>`}});var Zl={limite_en_cours:[1,20],archiver_fait_apres_jours:[1,365],prix_envie:[1,20]};D(`kf-param-options`,class extends k{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},erreurComptes:{type:Boolean},_ecranDemande:{state:!0},_erreurEcrans:{state:!0},_erreurs:{state:!0},_envoi:{state:!0}};appel=()=>Promise.resolve();lireComptes=()=>Promise.resolve(this.utilisateurs);constructor(){super(),this.utilisateurs=null,this.erreurComptes=!1,this._ecranDemande=null,this._erreurEcrans=null,this._erreurs={},this._envoi=!1}demanderEcran(e,t){this._ecranDemande={id:e,ajout:t}}async _reglage(e,t){this._erreurs={...this._erreurs,[t]:void 0};try{await this.appel(`reglages/modifier`,e)}catch(e){this._erreurs={...this._erreurs,[t]:L(e,[]).global??``},this.requestUpdate()}}_nombre(e,t){let n=t.target,r=Number(n.value),[i,a]=Zl[e],o=this.ctx.etat.reglages[e];!Number.isInteger(r)||r<i||r>a?(this._erreurs={...this._erreurs,[e]:w.parametres.options.borne(i,a)},n.value=String(o)):r!==o&&this._reglage({[e]:r},e)}async _confirmerEcran(){let e=this._ecranDemande;if(e&&!this._envoi){this._envoi=!0,this._erreurEcrans=null;try{let t=await this.lireComptes();if(!t){this._erreurEcrans=w.parametres.erreurComptes;return}let n=t.filter(e=>e.ecran).map(e=>e.id);if(n.includes(e.id)===e.ajout){this._ecranDemande=null;return}let r=e.ajout?[...n,e.id]:n.filter(t=>t!==e.id);await this.appel(`ecrans/modifier`,{ecrans_partages:r}),this._ecranDemande=null}catch(e){this._erreurEcrans=L(e,[]).global}finally{this._envoi=!1}}}_texteRetrait(e,t){let n=w.parametres.options;if(e?.membre_id){let r=this.ctx.etat.membres.get(e.membre_id)?.prenom??e.membre_id;return{texte:n.confirmerRetraitLie(t,r),danger:!0}}return e?.admin?{texte:n.confirmerRetraitAdmin(t),danger:!0}:{texte:n.confirmerRetrait(t),danger:!1}}_interrupteur(e,t,n,r=y){let i=this.ctx.etat.reglages[e];return g`<div class="ligne-option" data-reglage=${e}>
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
      ${this._erreurs[e]?g`<span class="erreur-champ">${this._erreurs[e]}</span>`:y}
    </div>`}_champNombre(e,t,n,r){let[i,a]=Zl[e];return g`<span class="ligne-nombre"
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
      >${this._erreurs[e]?g`<span class="erreur-champ">${this._erreurs[e]}</span>`:y}`}_ecrans(){let e=w.parametres.options,t=(this.utilisateurs??[]).filter(e=>e.eligible_ecran||e.ecran),n=this._ecranDemande,r=n?this.utilisateurs?.find(e=>e.id===n.id):void 0,i=n?r?.nom??n.id:``,a=this._texteRetrait(r,i),o=this.erreurComptes&&this._erreurEcrans===w.parametres.erreurComptes?null:this._erreurEcrans,s=this.ctx.panneaux,c=`param:ecrans`,l=g`${this.erreurComptes?g`<div class="bandeau erreur" role="alert">${w.parametres.erreurComptes}</div>`:y}
      ${o?g`<div class="bandeau erreur" role="alert">${o}</div>`:y}
      <span id="kf-lbl-ecrans" class="etiquette-champ">${e.comptesDeclares}</span>
      <div class="liste-ecrans" role="group" aria-labelledby="kf-lbl-ecrans">
        ${this.utilisateurs===null&&!this.erreurComptes?g`<span class="aide">${w.parametres.chargement}</span>`:t.length?t.map(t=>{let n=t.ecran&&!t.eligible_ecran;return g`<button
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
                </button>`}):g`<span class="aide">${e.aucunCompte}</span>`}
      </div>
      ${n?g`<kf-confirmation-inline
            .texte=${n.ajout?e.confirmerAjout(i):a.texte}
            .libelle=${e.confirmer}
            .danger=${!n.ajout&&a.danger}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._confirmerEcran()}
            .surAnnuler=${()=>this._ecranDemande=null}
          ></kf-confirmation-inline>`:y}
      <dl class="explication-ecran">
        <dt>${e.droits}</dt>
        <dd>${e.droitsTexte}</dd>
        <dt>${e.quiAgit}</dt>
        <dd>${e.quiAgitTexte}</dd>
      </dl>
      <p class="aide">${e.rappel}</p>`;return g`<section class="carte-param ecrans${K(s,c)}" aria-labelledby="kf-param-ecrans">
      ${q(s,{id:c,classe:`tete-param`,titreId:`kf-param-ecrans`,titre:e.ecrans,resume:this.utilisateurs?w.panneaux.ecrans(this.utilisateurs.filter(e=>e.ecran).length):``,erreur:this.erreurComptes})}
      ${J(s,c,l)}
    </section>`}_prixEnvie(){let e=w.parametres.options,t=this.ctx.etat.reglages.prix_envie,[n,r]=Zl.prix_envie,i=e=>{e<n||e>r||e===t||this._reglage({prix_envie:e},`prix_envie`)};return g`<span class="prix-envie-param" role="group" aria-labelledby="kf-lbl-prix-envie">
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
      ${this._erreurs.prix_envie?g`<span class="erreur-champ">${this._erreurs.prix_envie}</span>`:y}
    </span>`}_langueActuelle(){let e=this.ctx.etat.reglages.langue;return pt(e)?e:`auto`}_choixLangues(){return[{valeur:`auto`,nom:w.parametres.options.langueAuto,lang:St()},...vt.map(e=>({valeur:e.code,nom:e.nom,lang:e.code}))]}_aideLangue(e){let t=w.parametres.options,n=w.langues.noms;if(e!==`auto`)return t.langueAideForcee(n[e]);let r=n[ht(`auto`,this.ctx.langueProfil)],i=mt(this.ctx.langueSysteme);return i?`${t.langueAideAuto(r)} ${t.langueAideNotifications(n[i])}`:t.langueAideAuto(r)}_choisirLangue(e){e!==this._langueActuelle()&&this.ctx.actif&&this._reglage({langue:e},`langue`)}_clavierLangue(e,t){let n=e.key===`ArrowRight`||e.key===`ArrowDown`?1:e.key===`ArrowLeft`||e.key===`ArrowUp`?-1:0;if(!n)return;e.preventDefault();let r=this._choixLangues(),i=(t+n+r.length)%r.length;e.currentTarget.parentElement?.querySelectorAll(`[role=radio]`)[i]?.focus(),this._choisirLangue(r[i].valeur)}_langue(){let e=w.parametres.options,t=this._langueActuelle();return g`<div class="ligne-langue" data-reglage="langue">
      <span class="texte-option"
        ><strong id="kf-lbl-langue">${e.langue}</strong><span class="aide" id="kf-aide-langue"
          >${this._aideLangue(t)}</span
        ></span
      >
      <div
        class="segment-fiche choix-langue"
        role="radiogroup"
        aria-labelledby="kf-lbl-langue"
        aria-describedby="kf-aide-langue"
      >
        ${this._choixLangues().map((e,n)=>g`<button
            type="button"
            role="radio"
            lang=${e.lang}
            data-langue=${e.valeur}
            aria-checked=${e.valeur===t?`true`:`false`}
            tabindex=${e.valeur===t?`0`:`-1`}
            ?disabled=${!this.ctx.actif}
            @click=${()=>this._choisirLangue(e.valeur)}
            @keydown=${e=>this._clavierLangue(e,n)}
          >
            ${e.nom}
          </button>`)}
      </div>
      ${this._erreurs.langue?g`<span class="erreur-champ">${this._erreurs.langue}</span>`:y}
    </div>`}render(){let e=w.parametres.options,t=this.ctx.etat.reglages,n=this.ctx.panneaux,r=`param:options`,i=g`${this._langue()}
        ${this._interrupteur(`boite_a_idees`,e.boite,e.boiteAide)}
        ${this._interrupteur(`enfants_creent_directement`,e.enfantsCreent,e.enfantsCreentAide)}
        ${this._interrupteur(`archiver_fait`,e.faitsVisibles,t.archiver_fait?e.faitsVisiblesAide:e.faitsTousVisibles,this._champNombre(`archiver_fait_apres_jours`,e.faitsVisibles,e.jours(t.archiver_fait_apres_jours),t.archiver_fait))}
        ${this._interrupteur(`limite_en_cours_active`,e.limite,e.limiteAide,this._champNombre(`limite_en_cours`,e.limite,e.parEnfant,t.limite_en_cours_active))}
        ${this._interrupteur(`etoiles_actives`,e.etoiles,e.etoilesAide,t.etoiles_actives?this._prixEnvie():y)}
        ${t.etoiles_actives?g`<kf-param-envies .ctx=${this.ctx} .appel=${this.appel}></kf-param-envies>`:y}
        ${t.etoiles_actives?g`<kf-param-limite-envies .ctx=${this.ctx} .appel=${this.appel}></kf-param-limite-envies>`:y}
        ${t.etoiles_actives?g`<kf-param-verification .ctx=${this.ctx} .appel=${this.appel}></kf-param-verification>`:y}`;return g`${this._ecrans()}
      <section class="carte-param options${K(n,r)}" aria-labelledby="kf-param-options">
        ${q(n,{id:r,classe:`tete-param`,titreId:`kf-param-options`,titre:e.titre,resume:w.panneaux.options})}
        ${J(n,r,i)}
      </section>`}});var Ql=[`obligatoire`,`coup_de_main`],$l=[`nom`,`icone`,`couleur`,`nature_par_defaut`,`archive`];D(`kf-param-projets`,class extends k{static properties={ctx:{attribute:!1},etats:{attribute:!1},_edition:{state:!0},_form:{state:!0},_erreurs:{state:!0},_global:{state:!0},_confirmation:{state:!0},_envoi:{state:!0},_icones:{state:!0},_refusSuppression:{state:!0},_erreurLigne:{state:!0}};appel=()=>Promise.resolve();constructor(){super(),this.etats=null,this._edition=null,this._form=null,this._erreurs={},this._global=null,this._confirmation=!1,this._envoi=!1,this._icones=!1,this._refusSuppression=!1,this._erreurLigne=null}ouvrir(e){if(this._erreurs={},this._global=null,this._confirmation=!1,this._icones=!1,this._refusSuppression=!1,e===null||this._edition===e){this._edition=null,this._form=null;return}let t=e===`nouveau`?null:this.ctx.etat.projets.get(e);this._edition=e,this._form=t?{nom:t.nom,icone:t.icone,couleur:t.couleur,nature_par_defaut:t.nature_par_defaut}:{nom:``,icone:`mdi:folder`,couleur:Hr[this.ctx.etat.projets.size%Hr.length],nature_par_defaut:`coup_de_main`}}async _executer(e){this._envoi=!0,this._global=null;try{return await e(),!0}catch(e){let t=L(e,$l);return this._erreurs=t.champs,this._global=t.global,!1}finally{this._envoi=!1}}async _natureLigne(e,t){if(e.nature_par_defaut!==t){this._erreurLigne=null;try{await this.appel(`projet/modifier`,{projet_id:e.id,nature_par_defaut:t})}catch(e){this._erreurLigne=L(e,[]).global}}}async _enregistrer(e){e.preventDefault();let t=this._form,n=this._edition;if(!t||!n)return;let r=t.nom.trim();if(!r){this._erreurs={nom:w.parametres.nomVide};return}let i;if(n===`nouveau`)i=await this._executer(()=>this.appel(`projet/creer`,{...t,nom:r}));else{let e=this.ctx.etat.projets.get(n);if(!e)return;let a=Ur(e,{...t,nom:r});if(!Object.keys(a).length){this.ouvrir(null);return}i=await this._executer(()=>this.appel(`projet/modifier`,{projet_id:n,...a}))}i&&this.ouvrir(null)}async _archiver(e){await this._executer(()=>this.appel(`projet/modifier`,{projet_id:e.id,archive:!e.archive})),this._refusSuppression=!1}async _supprimer(){let e=this._edition;e&&(this._confirmation=!1,await this._executer(()=>this.appel(`projet/supprimer`,{projet_id:e}))?this.ouvrir(null):this._refusSuppression=!0)}_natures(e){return g`<div class="segment-fiche petit" role="radiogroup" aria-label=${w.parametres.projets.natureLibelle(e.nom)}>
      ${Ql.map(t=>g`<button
          type="button"
          role="radio"
          data-valeur=${t}
          aria-checked=${e.nature_par_defaut===t?`true`:`false`}
          ?disabled=${!this.ctx.actif}
          @click=${()=>void this._natureLigne(e,t)}
        >
          ${t===`coup_de_main`?w.natures.coupDeMainEtoile:w.natures.obligatoire}
        </button>`)}
    </div>`}_formulaire(){let e=this._form,t=this._edition;if(!e||!t)return y;let n=w.parametres.projets,r=t===`nouveau`?null:this.ctx.etat.projets.get(t)??null;return g`<form class="formulaire-param" @submit=${e=>void this._enregistrer(e)}>
      ${this._global?g`<div class="bandeau erreur" role="alert">
            ${this._global}
            ${this._refusSuppression&&r&&!r.archive?g`<button type="button" class="bouton petit" @click=${()=>void this._archiver(r)}>${n.archiverPlutot}</button>`:y}
          </div>`:y}
      <div class="champ-fiche">
        <label for="kf-projet-nom">${n.nom}</label>
        <input
          id="kf-projet-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom?`true`:`false`}
          .value=${N(e.nom)}
          @input=${e=>this._form={...this._form,nom:e.target.value}}
        />
        ${R(`kf-projet-nom-erreur`,this._erreurs.nom)}
      </div>
      <div class="champ-fiche">
        <span class="etiquette-champ">${n.icone}</span>
        <div class="ligne-icone">
          <span class="icone-projet-param" style=${A({color:j(e.couleur)})}
            ><kf-icone .icone=${e.icone}></kf-icone></span
          ><code class="mono">${e.icone}</code>
          <button type="button" class="bouton petit" aria-expanded=${this._icones?`true`:`false`} @click=${()=>this._icones=!this._icones}>
            ${w.fiche.chercherIcone}
          </button>
        </div>
        ${this._icones?g`<kf-recherche-icone
              .valeur=${e.icone}
              .surChoisir=${e=>{this._form={...this._form,icone:e},this._icones=!1}}
            ></kf-recherche-icone>`:y}
        ${R(`kf-projet-icone-erreur`,this._erreurs.icone)}
      </div>
      ${Gr(`kf-projet-couleur`,e.couleur,e=>this._form={...this._form,couleur:e},this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-projet-lbl-nature" class="etiquette-champ">${n.natureParDefaut}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-projet-lbl-nature">
          ${Ql.map(t=>g`<button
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
      ${this._confirmation?g`<kf-confirmation-inline
            .texte=${n.confirmerSuppression(r?.nom??``)}
            .libelle=${w.parametres.supprimer}
            .danger=${!0}
            .occupe=${this._envoi}
            .surConfirmer=${()=>void this._supprimer()}
            .surAnnuler=${()=>this._confirmation=!1}
          ></kf-confirmation-inline>`:g`<div class="boutons">
            ${r?g`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>this._confirmation=!0}>
                    ${w.parametres.supprimer}
                  </button>
                  <button type="button" class="bouton" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>void this._archiver(r)}>
                    ${r.archive?n.desarchiver:n.archiver}
                  </button>`:y}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${()=>this.ouvrir(null)}>${w.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi||!this.ctx.actif}>${w.parametres.enregistrer}</button>
          </div>`}
    </form>`}_entite(e){let t=Br(this.etats,e);return t?g`<span class="entite-todo mono" title=${w.parametres.projets.entite(t)}>${t}</span>`:y}render(){let e=w.parametres.projets,{etat:t}=this.ctx,n=this.ctx.panneaux,r=`param:projets`,i=[...t.projets.values()],a=()=>{Kc(this.ctx,r,this._edition!==null)&&this.ouvrir(`nouveau`)},o=g`${this._erreurLigne?g`<div class="bandeau erreur" role="alert">${this._erreurLigne}</div>`:y}
      ${this._edition===`nouveau`?this._formulaire():y}
      ${i.map(n=>g`<div class="ligne-param ligne-projet-param" data-projet=${n.id}>
            <span class="pastille grande" style=${A({background:j(n.couleur)})}></span>
            <span class="icone-projet-param" style=${A({color:j(n.couleur)})}><kf-icone .icone=${n.icone}></kf-icone></span>
            <span class="nom-param"
              >${n.nom}<span class="detail-param">${e.ouverts(Vr(t,n.id))}</span>
              ${n.archive?g`<span class="mention">${e.archive}</span>`:y}</span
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
          ${this._edition===n.id?this._formulaire():y}`)}
      <p class="aide">${e.note}</p>`;return g`<section class="carte-param${K(n,r)}" aria-labelledby="kf-param-projets">
      ${q(n,{id:r,classe:`tete-param`,titreId:`kf-param-projets`,titre:e.titre,resume:i.filter(e=>!e.archive).map(e=>e.nom).join(`, `),actions:g`<button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${a}>${e.nouveau}</button>`})}
      ${J(n,r,o)}
    </section>`}}),D(`kf-param-recurrences`,class extends k{static properties={ctx:{attribute:!1},_confirmation:{state:!0},_erreur:{state:!0},_envoi:{state:!0},_reprise:{state:!0}};appel=()=>Promise.resolve();ouvrirCarte=()=>void 0;ouvrirRegle=()=>void 0;lireApercu=()=>Promise.reject(/* @__PURE__ */ Error(`aperçu indisponible`));_prochaines=/* @__PURE__ */ new Map;constructor(){super(),this._confirmation=null,this._erreur=null,this._envoi=null,this._reprise=null}willUpdate(e){super.willUpdate(e);let t=this._reprise;if(t&&this._envoi!==t.id){let e=this.ctx.etat.recurrences.get(t.id);(!e||e.active)&&(this._reprise=null)}}updated(e){super.updated(e);for(let e of this.ctx.etat.recurrences.values())_s(e)&&this._prochaines.get(e.id)?.version!==e.version&&this._lireProchaine(e)}async _lireProchaine(e){let{id:t,version:n}=e;this._prochaines.set(t,{version:n,apercu:null});let r=null;try{r=await this.lireApercu({recurrence_id:t,nombre:1})}catch{}this._prochaines.get(t)?.version===n&&r&&(this._prochaines.set(t,{version:n,apercu:r}),this.requestUpdate())}_prochaine(e){let t=w.recurrence,n=this._prochaines.get(e.id),r=n?.version===e.version?n.apercu?.prochaines[0]:void 0,i=gs(e);return`${r?t.prochaine(cs(r.date,i),ds(r,this.ctx.etat)):t.prochaine(cs(e.attendue_le,i),``)} ${t.apparaitCeJourLa}`}_derniereCarte(e){for(let t of this.ctx.etat.tickets.values())if(t.recurrence_id===e.id&&t.occurrence===e.derniere_occurrence&&!t.archive_le)return t}async _envoyer(e,t,n={}){this._envoi=e.id,this._erreur=null;try{await this.appel(t,{recurrence_id:e.id,version:e.version,...n}),this._confirmation=null}catch(e){this._erreur=L(e,[]).global}finally{this._envoi=null}}_focaliser(e){this.updateComplete.then(()=>this.querySelector(e)?.focus())}ouvrirReprise(e){let t=this.ctx.etat.recurrences.get(e);t&&!t.active&&t.terminee_le&&(this._ouvrirReprise(t),this.updateComplete.then(()=>this.querySelector(`[data-regle="${e}"]`)?.scrollIntoView?.({block:`nearest`})))}_ouvrirReprise(e){this._erreur=null,this._confirmation=null,this._reprise={id:e.id,base:e,brouillon:Bo(e),erreurFin:null,erreur:null},this._focaliser(`[data-regle="${e.id}"] .reprise-fin [role=radio][aria-checked=true]`)}_fermerReprise(e){this._reprise=null,this._focaliser(`[data-regle="${e.id}"] button.reprendre`)}_majReprise(e){let t=this._reprise;t&&(this._reprise={...t,brouillon:{...t.brouillon,...e},erreurFin:null})}async _reprendre(e){let t=this._reprise;if(!t||t.id!==e.id||this._envoi!==null)return;let n=Ho(t.brouillon);if(n){this._reprise={...t,erreurFin:n,erreur:null},this._focaliser(`[data-regle="${e.id}"] .reprise-fin [data-champ=reprise-fin]`);return}this._envoi=e.id,this._reprise={...t,erreurFin:null,erreur:null};let r=t.base;try{Vo(r,t.brouillon)&&(r=(await this.appel(`recurrence/modifier`,{recurrence_id:e.id,version:r.version,fin:Ro(t.brouillon)}))?.recurrence??this.ctx.etat.recurrences.get(e.id)??r,this._reprise?.id===e.id&&(this._reprise={...this._reprise,base:r})),await this.appel(`recurrence/activer`,{recurrence_id:e.id,version:r.version,active:!0}),this._reprise=null,this._focaliser(`[data-regle="${e.id}"] .boutons-regle button`)}catch(t){let n=this._reprise;if(n?.id!==e.id)return;if(E(t)===`version_conflict`){let t=this.ctx.etat.recurrences.get(e.id)??r;this._reprise={...n,base:t,erreur:w.recurrence.repriseConflitVersion}}else{let{champs:e,global:r}=L(t,[`fin`]);this._reprise={...n,erreurFin:e.fin??null,erreur:r}}}finally{this._envoi=null}}_editeurFin(e,t){let n=w.recurrence,r=t.brouillon,i=e.id,a=this._envoi!==null||!this.ctx.actif,o=`kf-reprise-erreur-${i}`,s=`kf-reprise-aide-${i}`,c=t.erreurFin?`true`:`false`,l=t.erreurFin?o:y;return g`<form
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
          ${Do.map(e=>g`<button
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
        ${r.fin===`le`?g`<input
              class="champ court"
              type="date"
              data-champ="reprise-fin"
              aria-label=${n.dateFin}
              min=${e.debut}
              aria-invalid=${c}
              aria-describedby=${l}
              .value=${N(r.finDate)}
              @input=${e=>this._majReprise({finDate:e.target.value})}
            />`:y}
        ${r.fin===`apres`?g`<div class="ligne-intervalle">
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
                .value=${N(String(r.finNombre))}
                @input=${e=>this._majReprise({finNombre:Number(e.target.value)})}
              />
              <span>${n.fois}</span>
            </div>`:y}
        ${t.erreurFin?g`<span class="erreur-champ" id=${o}>${t.erreurFin}</span>`:y}
      </div>
      ${t.erreur?g`<div class="bandeau erreur" role="alert">${t.erreur}</div>`:y}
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
    </form>`}_etat(e){let t=w.recurrence.etats;return e.active?t.active:e.terminee_le?t.terminee(Xt(e.terminee_le)):t.arretee}_picto(e){let t=e.modele.picto,n=M(t);return!t||!n?g`<span class="picto-regle" aria-hidden="true">${js}</span>`:g`<span class="picto-regle" aria-hidden="true"
      >${n===`emoji`?t:g`<kf-icone .icone=${t} .repli=${t.slice(4)}></kf-icone>`}</span
    >`}_boutons(e){let t=w.recurrence,n=this._envoi!==null||!this.ctx.actif;return this._confirmation===e.id?g`<kf-confirmation-inline
        .texte=${t.confirmerSupprimerRegle}
        .libelle=${t.boutonSupprimerRegle}
        .danger=${!0}
        .occupe=${this._envoi===e.id}
        .surConfirmer=${()=>void this._envoyer(e,`recurrence/supprimer`)}
        .surAnnuler=${()=>this._confirmation=null}
      ></kf-confirmation-inline>`:!e.active&&this._reprise?.id===e.id?this._editeurFin(e,this._reprise):g`<div class="boutons-regle">
      ${e.active?g`<button
            type="button"
            class="bouton petit arreter"
            ?disabled=${n}
            @click=${()=>void this._envoyer(e,`recurrence/activer`,{active:!1})}
          >
            ${t.arreterCourt}
          </button>`:g`<button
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
    </div>`}_ligne(e){let t=w.recurrence,{etat:n}=this.ctx,r=e.active?xs(e,n):void 0,i=!r&&_s(e),a=i?this._derniereCarte(e):void 0,o=this._etat(e);return g`<li class="ligne-param ligne-regle ${e.active?``:`archive-grise`}" data-regle=${e.id}>
      ${this._picto(e)}
      <div class="texte-regle">
        <span class="nom-param">${e.modele.titre}
          <span class="badge-etat ${e.active?`active`:e.terminee_le?`terminee`:`arretee`}"
            >${o}</span
          ></span
        >
        <span class="aide resume-regle">${us(e,n)}</span>
        ${r?g`<button
              type="button"
              class="lien ouvrir-carte"
              aria-label=${t.ouvrirCarteDe(e.modele.titre)}
              @click=${()=>this.ouvrirCarte(r.id)}
            >
              ${t.ouvrirCarte}
            </button>`:y}
        ${i?g`<span class="aide prochaine-regle">${this._prochaine(e)}</span>`:y}
        ${r?y:g`<button
              type="button"
              class="lien modifier-regle"
              aria-label=${t.modifierRegleDe(e.modele.titre)}
              @click=${()=>this.ouvrirRegle(e.id)}
            >
              ${t.modifierRegle}
            </button>`}
        ${a?g`<button
              type="button"
              class="lien ouvrir-carte ouvrir-derniere-carte"
              aria-label=${t.ouvrirDerniereCarteDe(e.modele.titre)}
              @click=${()=>this.ouvrirCarte(a.id)}
            >
              ${t.ouvrirDerniereCarte}
            </button>`:y}
      </div>
      ${this._boutons(e)}
    </li>`}render(){let e=w.recurrence,t=[...this.ctx.etat.recurrences.values()].sort((e,t)=>Number(t.active)-Number(e.active)||e.modele.titre.localeCompare(t.modele.titre,Ct())),n=this.ctx.panneaux,r=`param:recurrences`,i=g`${this._erreur?g`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:y}
      ${t.length?g`<ul class="liste-regles">
            ${t.map(e=>this._ligne(e))}
          </ul>`:g`<p class="aide">${e.aucune}</p>`}`;return g`<section class="carte-param recurrences${K(n,r)}" aria-labelledby="kf-param-recurrences">
      ${q(n,{id:r,classe:`tete-param`,titreId:`kf-param-recurrences`,titre:e.titreParametres,nombre:t.length?g`<span class="nombre">${t.length}</span>`:y,resume:w.panneaux.regles(t.length)})}
      ${J(n,r,i)}
    </section>`}});var eu=`nouveau`;D(`kf-param-modeles`,class extends k{static properties={ctx:{attribute:!1},etats:{attribute:!1},ouvrirInitial:{attribute:!1},_ouvert:{state:!0},_initial:{state:!0},_dernier:{state:!0},_glisse:{state:!0},_ordre:{state:!0},_annonce:{state:!0},_archivesOuverts:{state:!0},_quitterVers:{state:!0},_erreur:{state:!0}};appel=()=>Promise.resolve();surRetour=()=>void 0;_glisser=new Vl(()=>[...this.querySelectorAll(`.liste-param-modeles > li`)],e=>this._glisse=e,(e,t)=>void this._ordonner(e,t));constructor(){super(),this.etats=null,this.ouvrirInitial=null,this._ouvert=null,this._initial=null,this._dernier=null,this._glisse=null,this._ordre=null,this._annonce=``,this._archivesOuverts=!1,this._quitterVers=null,this._erreur=null}firstUpdated(){this.ouvrirInitial&&this._ouvrir(this.ouvrirInitial),this.querySelector(`h1`)?.focus()}_modele(e){let t=this.ctx.etat.modeles?.get(e)??null,n=this._dernier?.id===e?this._dernier:null;return t&&n?n.version>t.version?n:t:t??n}_actifs(){let e=rn(this.ctx.etat);if(!this._ordre)return e;let t=new Map(e.map(e=>[e.id,e])),n=this._ordre.map(e=>t.get(e)).filter(e=>!!e);return n.length===e.length?n:e}_demander(e){e!==this._ouvert&&(this.querySelector(`kf-fiche-modele`)?.modifiee()?this._quitterVers=e:this._ouvrir(e))}_ouvrir(e){if(this._quitterVers=null,e===eu)this._ouvert=eu,this._initial=wn(this.ctx.etat);else{let t=this._modele(e);if(!t)return;this._ouvert=e,this._initial=Tn(t,this.ctx.etat)}this.updateComplete.then(()=>{let e=this.querySelector(`kf-fiche-modele`);e?.scrollIntoView?.({block:`start`,behavior:`smooth`}),e?.querySelector(`#kf-modele-titre`)?.focus()})}async _ordonner(e,t){let n=on(this._actifs().map(e=>e.id),e,t);this._ordre=n,this._erreur=null;try{await this.appel(`modele/ordonner`,{modele_ids:n})}catch(e){this._erreur=Pt(e)??w.erreurs.inattendue}finally{this._ordre=null}}_clavier(e,t,n){let r=e.key===`ArrowUp`?-1:+(e.key===`ArrowDown`);if(!r)return;e.preventDefault();let i=this._actifs().length,a=t+r;a<0||a>=i||(this._annonce=w.modeles.parametres.position(n.nom,a+1,i),this._ordonner(t,a),this.updateComplete.then(()=>this.querySelector(`[data-modele="${n.id}"] .poignee-modele`)?.focus()))}_ligne(e,t){let{etat:n}=this.ctx,r=w.modeles.parametres,i=this._ouvert===e.id,a=hn(e,n),o=this._glisse&&t===this._glisse.de;return g`<li
      class="ligne-param-modele ${i?`courante`:``} ${o?`glissee`:``} ${e.archive?`archivee`:``}"
      data-modele=${e.id}
    >
      ${t===null?y:g`<button
            type="button"
            class="poignee-modele"
            aria-label=${r.deplacer(e.nom)}
            ?disabled=${!this.ctx.actif}
            @pointerdown=${e=>this._glisser.commencer(e,t)}
            @keydown=${n=>this._clavier(n,t,e)}
          >
            <svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true">
              ${[3,9,15].map(e=>_`<circle cx="3" cy=${e} r="1.6" fill="currentColor"></circle>
                  <circle cx="9" cy=${e} r="1.6" fill="currentColor"></circle>`)}
            </svg>
          </button>`}
      <button
        type="button"
        class="choisir-param-modele"
        aria-current=${i?`true`:`false`}
        @click=${()=>this._demander(e.id)}
      >
        ${nr(e.contenu,n,38)}
        <span class="textes-modele">
          <span class="nom-modele">${e.nom}</span>
          <span class="resume-modele">${pn(e,n)}</span>
          ${a.map(e=>g`<span class="avertissement-modele">${e}</span>`)}
        </span>
      </button>
    </li>`}_liste(){let e=this._actifs(),t=this._glisse;return g`<ul class="liste-param-modeles">
      ${(t?on(e,t.de,t.vers):e).map(t=>this._ligne(t,e.indexOf(t)))}
    </ul>`}_fiche(){if(!this._ouvert||!this._initial)return y;let e=this._ouvert===eu?null:this._modele(this._ouvert);return this._ouvert!==eu&&!e?y:g`<kf-fiche-modele
      .ctx=${this.ctx}
      .modele=${e}
      .initial=${this._initial}
      .etats=${this.etats}
      .appel=${this.appel}
      .surEnregistre=${e=>{this._dernier=e,this._ouvert=e.id,this._initial=Tn(e,this.ctx.etat)}}
      .surSupprime=${()=>{this._ouvert=null,this._initial=null,this._dernier=null}}
      .surRecharger=${()=>{let e=this._ouvert;this._dernier=null,e&&e!==eu&&this._ouvrir(e)}}
    ></kf-fiche-modele>`}render(){let e=w.modeles.parametres,t=an(this.ctx.etat);return g`<div class="page-modeles">
      <nav class="fil-param" aria-label=${e.titre}>
        <button type="button" class="lien retour-parametres" @click=${()=>this.surRetour()}>${e.fil}</button>
        <span aria-hidden="true">›</span>
        <span aria-current="page">${e.titre}</span>
      </nav>
      <h1 tabindex="-1">${e.titre}</h1>
      <p class="intro-modeles">${e.intro}</p>
      ${this._erreur?g`<div class="bandeau erreur" role="alert">${this._erreur}</div>`:y}
      <section class="carte-param liste-modeles-param" aria-labelledby="kf-liste-modeles">
        <h2 id="kf-liste-modeles" class="visuellement-cache">${e.liste}</h2>
        ${rn(this.ctx.etat).length?this._liste():g`<p class="aide">${e.aucun}</p>`}
        <button
          type="button"
          class="nouveau-modele"
          ?disabled=${!this.ctx.actif}
          @click=${()=>this._demander(eu)}
        >
          ${e.nouveau}
        </button>
        ${t.length?g`<details class="archives-modeles" ?open=${this._archivesOuverts}>
              <summary @click=${e=>{e.preventDefault(),this._archivesOuverts=!this._archivesOuverts}}>${e.archives(t.length)}</summary>
              <ul class="liste-archives-modeles">
                ${t.map(e=>this._ligne(e,null))}
              </ul>
            </details>`:y}
      </section>
      <div class="visuellement-cache" aria-live="polite">${this._annonce}</div>
      ${this._quitterVers?g`<kf-confirmation-inline
            .texte=${w.modeles.fiche.quitter}
            .libelle=${w.modeles.fiche.abandonner}
            .danger=${!0}
            .surConfirmer=${()=>this._ouvrir(this._quitterVers)}
            .surAnnuler=${()=>this._quitterVers=null}
          ></kf-confirmation-inline>`:y}
      ${this._fiche()}
    </div>`}});var tu={membre:`membres`,"archiver-membre":`membres`,"refus-archivage":`membres`,"refus-membre":`membres`,"archiver-groupe":`groupes`,projet:`projets`,archives:`archives`,recurrences:`recurrences`,reprise:`recurrences`,tirelires:`tirelires`,tirelire:`tirelires`,options:`options`,envies:`options`,notifications:`notifications`,"confirmer-ecran":`ecrans`,assistants:`assistants`};D(`kf-parametres`,class extends k{static properties={ctx:{attribute:!1},utilisateurs:{attribute:!1},erreurComptes:{type:Boolean},personnes:{attribute:!1},etats:{attribute:!1},destinataires:{attribute:!1},erreurDestinataires:{type:Boolean},page:{attribute:!1},modeleOuvert:{attribute:!1}};surPage=()=>void 0;appel=()=>Promise.resolve();tester=()=>Promise.resolve({envoyees:[],erreurs:[]});lireComptes=()=>Promise.resolve(this.utilisateurs);surRetour=()=>void 0;ouvrirCarte=()=>void 0;ouvrirRegle=()=>void 0;lireApercu=()=>Promise.reject(/* @__PURE__ */ Error(`aperçu indisponible`));ouvrir=``;constructor(){super(),this.utilisateurs=null,this.erreurComptes=!1,this.personnes=null,this.etats=null,this.destinataires=null,this.erreurDestinataires=!1,this.page=``,this.modeleOuvert=null}async firstUpdated(){let[e,t]=this.ouvrir.split(`:`);if(!e)return;await this.updateComplete;let n=tu[e];n&&(await this._montrer(n),await this.updateComplete);let r=this.querySelector(`kf-param-membres`),i=this.querySelector(`kf-param-projets`),a=this.querySelector(`kf-param-options`),o=this.querySelector(`kf-param-groupes`);if(e===`membre`&&t&&r?.ouvrir(t),e===`archiver-membre`&&t&&r?.demanderArchivage(t),e===`archiver-groupe`&&t&&o?.demanderArchivage(t),e===`refus-archivage`&&t&&r?.archiverDirectement(t),e===`recurrences`||e===`reprise`){let n=this.querySelector(`kf-param-recurrences`);n?.scrollIntoView?.({block:`start`}),e===`reprise`&&t&&n?.ouvrirReprise(t)}if((e===`tirelires`||e===`tirelire`||e===`options`)&&(this.querySelector(e===`options`?`kf-param-options .options`:`kf-param-etoiles`)?.scrollIntoView?.({block:`start`}),e===`tirelire`&&t&&this.querySelector(`kf-param-etoiles`)?.ouvrir(t)),e===`envies`){let e=this.querySelector(`kf-param-envies`);t===`ajouter`?e?.ouvrir():t&&e?.ouvrir(t),await e?.updateComplete,e?.scrollIntoView?.({block:`start`})}if(e===`assistants`&&this.querySelector(`kf-param-assistants`)?.scrollIntoView?.({block:`start`}),e===`notifications`&&this.querySelector(`kf-param-notifications`)?.scrollIntoView?.({block:`start`}),e===`projet`&&t&&i?.ouvrir(t),e===`refus-membre`){let e=[...this.ctx.etat.membres.values()].find(e=>e.id!==this.ctx.acteur.membreId&&Ir(this.ctx.etat,e.id));e&&r?.supprimerDirectement(e.id)}if(e===`confirmer-ecran`){let e=()=>{let t=this.utilisateurs?.find(e=>e.eligible_ecran&&!e.ecran);t?a?.demanderEcran(t.id,!0):setTimeout(e,100)};e()}}async _montrer(e){await this.ctx.panneaux?.montrer(`param:${e}`)}_appelDe(e){return async(t,n)=>{try{return await this.appel(t,n)}catch(n){throw this._montrer(t===`ecrans/modifier`?`ecrans`:e),n}}}_testerNotification=async e=>{try{let t=await this.tester(e);return t.erreurs.length&&this._montrer(`notifications`),t}catch(e){throw this._montrer(`notifications`),e}};_relireComptes=async()=>{let e=await this.lireComptes();return e||this._montrer(`ecrans`),e};_toutReplier(){let e=this.ctx.panneaux;if(!e)return y;let t=Uc(this.ctx.etat),n=!t.some(t=>e.ouvert(t));return g`<button type="button" class="lien tout-replier" @click=${()=>e.regler(t,n)}>
      ${n?w.panneaux.toutOuvrir:w.panneaux.toutReduire}
    </button>`}_ligneModeles(){if(!this.ctx.etat.modeles)return g``;let e=w.modeles.parametres,t=rn(this.ctx.etat).length;return g`<button type="button" class="carte-param ligne-nav-modeles" @click=${()=>this.surPage(`modeles`)}>
      <span class="titre-nav">${e.ligne}</span>
      <span class="mention">${e.ligneNombre(t)}</span>
      <span aria-hidden="true" class="chevron">›</span>
    </button>`}render(){let e=w.parametres;return this.page===`modeles`&&this.ctx.etat.modeles?g`<div class="parametres">
        <kf-param-modeles
          .ctx=${this.ctx}
          .etats=${this.etats}
          .appel=${this.appel}
          .ouvrirInitial=${this.modeleOuvert}
          .surRetour=${()=>this.surPage(``)}
        ></kf-param-modeles>
      </div>`:g`<div class="parametres">
      <div class="tete-parametres">
        <button type="button" class="bouton petit retour" @click=${()=>this.surRetour()}>${e.retour}</button>
        <h1>${e.titre}</h1>
        <span class="mention">${e.reserve}</span>
        ${this._toutReplier()}
      </div>
      <div class="grille-parametres">
        <kf-param-membres
          .ctx=${this.ctx}
          .utilisateurs=${this.utilisateurs}
          .personnes=${this.personnes}
          .destinataires=${this.destinataires}
          .appel=${this._appelDe(`membres`)}
        ></kf-param-membres>
        <kf-param-options
          .ctx=${this.ctx}
          .utilisateurs=${this.utilisateurs}
          .erreurComptes=${this.erreurComptes}
          .appel=${this._appelDe(`options`)}
          .lireComptes=${this._relireComptes}
        ></kf-param-options>
        <kf-param-etoiles .ctx=${this.ctx} .appel=${this._appelDe(`tirelires`)}></kf-param-etoiles>
        <kf-param-notifications
          .ctx=${this.ctx}
          .destinataires=${this.destinataires}
          .erreurDestinataires=${this.erreurDestinataires}
          .appel=${this._appelDe(`notifications`)}
          .tester=${this._testerNotification}
        ></kf-param-notifications>
        <kf-param-groupes .ctx=${this.ctx} .appel=${this._appelDe(`groupes`)}></kf-param-groupes>
        <kf-param-projets .ctx=${this.ctx} .etats=${this.etats} .appel=${this._appelDe(`projets`)}></kf-param-projets>
        <kf-param-recurrences
          .ctx=${this.ctx}
          .appel=${this._appelDe(`recurrences`)}
          .ouvrirCarte=${this.ouvrirCarte}
          .ouvrirRegle=${this.ouvrirRegle}
          .lireApercu=${this.lireApercu}
        ></kf-param-recurrences>
        ${this._ligneModeles()}
        <kf-param-assistants .ctx=${this.ctx} .appel=${this._appelDe(`assistants`)}></kf-param-assistants>
        <kf-param-archives .ctx=${this.ctx} .appel=${this._appelDe(`archives`)}></kf-param-archives>
      </div>
    </div>`}});function nu(e){let{etat:t,acteur:n}=e;return n.profil!==`parent`||!t.enviesProposees||t.reglages.etoiles_actives===!1?y:g`<button
    type="button"
    class="bouton petit bouton-envies-parents"
    @click=${()=>e.action({type:`envies-parents`})}
  >
    ${Ia(18)}${w.enviesParents.bouton}
  </button>`}function ru(e){return[...e].filter(e=>e.statut===`idee`&&!e.archive_le).sort((e,t)=>e.cree_le<t.cree_le?-1:e.cree_le>t.cree_le?1:e.id<t.id?-1:1)}function iu(e,t){let n=e.envie?.membre??e.cree_par;return n?t.membres.get(n):void 0}function au(e,t){return[...new Set(e.map(e=>iu(e,t)))].flatMap(e=>e?[e.prenom]:[]).join(`, `)}D(`kf-ligne-a-valider`,class extends k{static properties={ctx:{attribute:!1},ticket:{attribute:!1},_nature:{state:!0},_confirmerEcart:{state:!0}};constructor(){super(),this._nature=null,this._confirmerEcart=!1}_ecarterEnvie(){this._confirmerEcart=!1,this.ctx.action({type:`ecarter`,ticketId:this.ticket.id,confirme:!0})}_natureCourante(){return this._nature??this.ctx.etat.projets.get(this.ticket.projet)?.nature_par_defaut??`obligatoire`}_picto(){let e=this.ticket,t=M(e.picto),n=this.ctx.etat.projets.get(e.projet);return g`<span class="picto-valider" aria-hidden="true">${t===`emoji`?e.picto:t===`mdi`&&e.picto?g`<kf-icone .icone=${e.picto} .repli=${`•`}></kf-icone>`:g`<kf-icone .icone=${n?.icone??``} .repli=${`•`}></kf-icone>`}</span>`}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket,a=w.enfants.aValider,o=iu(i,e),s=o?.prenom??``,c=!n||r.has(i.id)||!_i(t,i),l=i.envie?.etat===`reservee`,u=i.envie?a.envieDe(s,i.envie.prix):o?a.ideeDe(o.prenom):i.cree_par_systeme?a.parAutomatisation:a.ideeProposee,d=this._natureCourante(),f=g`<button
      type="button"
      class="bouton petit ouvrir"
      @click=${()=>this.ctx.action({type:`apercu`,ticketId:i.id})}
    >
      ${a.ouvrir}
    </button>`;return g`<div class="ligne-valider-enfant ${i.envie?`envie`:``}" data-ticket=${i.id}>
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
        ${i.envie?g`<span class="choix-envie">
                <button
                  type="button"
                  class="bouton succes petit oui"
                  ?disabled=${c}
                  @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id})}
                >
                  ${a.oui}
                </button>
                ${l?g`<span class="aide">${a.ouiAide(i.envie.prix,s)}</span>`:y}
              </span>
              ${this._confirmerEcart?g`<kf-confirmation-inline
                    class="confirmer-ecart"
                    .texte=${a.confirmerEcart(i.envie.prix,s,l)}
                    .libelle=${a.ouiEcarter}
                    .occupe=${c}
                    .surConfirmer=${()=>this._ecarterEnvie()}
                    .surAnnuler=${()=>this._confirmerEcart=!1}
                  ></kf-confirmation-inline>`:g`<span class="choix-envie">
                    <button
                      type="button"
                      class="bouton petit pas-maintenant"
                      ?disabled=${c}
                      @click=${()=>this._confirmerEcart=!0}
                    >
                      ${a.pasMaintenant}
                    </button>
                    ${l?g`<span class="aide">${a.nonAide(i.envie.prix,s)}</span>`:y}
                  </span>`}
              ${f}`:g`<span class="segment-fiche nature-valider" role="radiogroup" aria-label=${a.nature}>
                <button
                  type="button"
                  role="radio"
                  data-valeur="coup_de_main"
                  aria-checked=${d===`coup_de_main`?`true`:`false`}
                  title=${a.natureEtoile}
                  aria-label=${a.natureEtoile}
                  @click=${()=>this._nature=`coup_de_main`}
                >
                  ${H(18)}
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
                  ${Ma(18)}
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
    </div>`}}),D(`kf-idees-a-valider`,class extends k{static properties={ctx:{attribute:!1}};surRetour=()=>void 0;render(){let e=w.enfants.aValider,t=ru(this.ctx.etat.tickets.values());return g`<section class="idees-a-valider" aria-labelledby="kf-titre-idees-a-valider">
      <div class="tete-idee">
        <button type="button" class="bouton" @click=${()=>this.surRetour()}>← ${e.retour}</button>
        <h1 id="kf-titre-idees-a-valider">${e.titre}</h1>
        <span class="nombre">${t.length}</span>
        <span class="espace"></span>
        ${nu(this.ctx)}
      </div>
      ${t.length===0?g`<p class="aide">${e.vide}</p>`:y}
      <div class="liste-a-valider">
        ${X(t,e=>e.id,e=>g`<kf-ligne-a-valider .ctx=${this.ctx} .ticket=${e}></kf-ligne-a-valider>`)}
      </div>
    </section>`}});var ou=o`
  kf-param-assistants {
    order: 7;
  }
  .contenu-assistants {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .section-assistants {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 10px;
    border-top: 1px solid var(--kf-bordure);
  }
  .section-assistants .sous-titre-param {
    margin: 0;
    color: var(--kf-texte);
    font-size: 15px;
  }
  .modes-assistants,
  .cases-assistants {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 8px;
  }
  .mode-assistants,
  .case-assistants {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .case-assistants {
    align-items: center;
  }
  .mode-assistants > span:last-child {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .mode-assistants.choisi,
  .case-assistants.cochee {
    border-color: var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 8%, var(--kf-surface));
  }
  .case-assistants.grisee {
    cursor: default;
    opacity: 0.6;
  }
  .pastille-radio {
    flex: none;
    width: 18px;
    height: 18px;
    margin-top: 2px;
    border-radius: 50%;
    border: 2px solid var(--kf-texte-2);
    box-sizing: border-box;
  }
  .choisi .pastille-radio {
    border-color: var(--kf-primaire);
    background: radial-gradient(var(--kf-primaire) 45%, transparent 50%);
  }
  .jamais-assistants {
    margin: 0;
  }
  .envoye-assistants {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 8px;
  }
  .encadre-assistants {
    padding: 10px 12px;
    border-radius: 10px;
    font-size: 13px;
    background: color-mix(in srgb, var(--kf-succes) 10%, var(--kf-surface));
  }
  .encadre-assistants.jamais {
    background: color-mix(in srgb, var(--kf-erreur) 8%, var(--kf-surface));
  }
  .encadre-assistants p {
    margin: 4px 0 0;
  }
  .adresse-assistants {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .adresse-assistants code {
    flex: 1 1 220px;
    min-width: 0;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface-2);
    overflow-wrap: anywhere;
  }
  .etat-mcp {
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 13px;
    background: color-mix(in srgb, var(--kf-primaire) 8%, var(--kf-surface));
  }
  .etat-mcp.ok {
    background: color-mix(in srgb, var(--kf-succes) 14%, var(--kf-surface));
  }
  .etat-mcp.alerte {
    background: color-mix(in srgb, var(--kf-alerte) 16%, var(--kf-surface));
  }
  .clients-assistants {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
    gap: 8px;
  }
  .clients-assistants li {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
  }
  .clients-assistants a {
    color: var(--kf-primaire);
    font-weight: 600;
  }
  .tete-journal-assistants {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .journal-assistants {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .geste-assistant {
    display: grid;
    grid-template-columns: 110px 90px 1fr auto;
    align-items: baseline;
    gap: 4px 10px;
    padding: 6px 0;
    border-top: 1px solid var(--kf-bordure);
    font-size: 13px;
  }
  .geste-assistant .quand {
    color: var(--kf-texte-2);
  }
  .geste-assistant.refus .quoi {
    color: var(--kf-erreur);
    font-weight: 600;
  }
  .geste-assistant .via {
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--kf-surface-2);
    font-size: 12px;
  }
  .etroit .geste-assistant {
    grid-template-columns: 1fr auto;
  }
  .etroit .geste-assistant .quoi {
    grid-column: 1 / -1;
  }
`,su=o`
  /* Ouvert, l'enveloppe ne compte pas dans la mise en page ; réduit, tout est caché. */
  .contenu-repliable {
    display: contents;
  }
  .contenu-repliable[hidden] {
    display: none;
  }

  /* En-tête : toute la ligne de titre bascule le bloc */
  .bloc .tete-repliable,
  .carte-param .tete-repliable {
    align-items: center;
  }
  .tete-repliable .lien {
    align-self: center;
  }
  .tete-repliable h2 {
    flex: 1 1 160px;
    min-width: 0;
  }
  .replier {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 36px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--kf-texte);
    font: inherit;
    text-align: left;
  }
  .textes-replier {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 2px 8px;
  }
  .titre-panneau {
    font-weight: 700;
  }
  .replier .nombre {
    flex: none;
  }
  .resume-panneau {
    flex: 1 1 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    font-weight: 500;
    color: var(--kf-texte-2);
  }
  .resume-panneau.erreur {
    font-weight: 700;
    color: color-mix(in srgb, var(--kf-erreur) 60%, var(--kf-texte));
  }
  .mention-replier {
    margin-left: auto;
  }
  .chevron-replier {
    flex: none;
  }
  .replier[aria-expanded="true"] .chevron-replier {
    transform: rotate(180deg);
  }

  /* Pastilles de nombre de « Mes tâches » */
  .bloc.a-verifier .replier .nombre,
  .bloc.a-valider .replier .nombre,
  .bloc-a-prendre .replier .nombre {
    min-width: 22px;
    padding: 1px 6px;
    border-radius: 99px;
    color: #ffffff;
    font-size: 12px;
    font-weight: 700;
    line-height: 20px;
    text-align: center;
  }
  .bloc.a-verifier .replier .nombre {
    background: #8a5a00;
  }
  .bloc.a-valider .replier .nombre {
    background: #6d3fc0;
  }
  .bloc-a-prendre .replier .nombre {
    background: #3d4955;
  }

  /* « Modèles de tâches » : une ligne, au bureau aussi. */
  .carte-param.ligne-nav-modeles {
    flex-direction: row;
  }

  /* Téléphone */
  .etroit .tete-repliable {
    flex-wrap: wrap;
    padding: 0;
  }
  .etroit .replier {
    min-height: 48px;
  }
  /* « Gérer » : une cible à part, à côté de la ligne de repli. */
  .etroit .tete-repliable .lien {
    min-width: 44px;
    min-height: 44px;
  }
  .etroit .bloc.repliable {
    padding: 0 12px 12px;
  }
  .etroit .bloc.repliable.reduit {
    padding-bottom: 0;
  }
  .etroit .grille-parametres {
    gap: 8px;
  }
  /* « Modèles de tâches » : une ligne, comme les blocs réduits qui l'entourent. */
  .etroit .ligne-nav-modeles {
    min-height: 58px;
    padding: 0 14px;
  }
  .etroit .carte-param.repliable {
    padding: 0 14px 14px;
  }
  .etroit .carte-param.repliable.reduit {
    padding-bottom: 0;
  }
  .etroit .tete-param .replier {
    min-height: 58px;
  }
  .etroit .tete-param .titre-panneau {
    font-size: 16px;
  }
  /* Le résumé passe sous le titre (maquette ParametresMobile). */
  .etroit .tete-param .textes-replier {
    flex-wrap: wrap;
  }
  .etroit .tete-param .resume-panneau {
    flex-basis: 100%;
  }

  /* « Tout réduire » / « Tout ouvrir » */
  .tout-replier {
    align-self: center;
    min-height: 44px;
    margin-left: auto;
    text-decoration: none;
    font-weight: 700;
  }

  /* Colonnes : ouverte, la ligne de titre ; réduite, une bande à hauteur de colonne */
  .colonne .tete-repliable .replier {
    gap: 5px;
  }
  .colonne .tete-repliable h2 {
    flex-basis: 0;
  }
  .colonne:not(.reduite) .tete-repliable h2 {
    container: tete-colonne / inline-size;
  }
  /* Colonne étroite : l'indication (« 14 jours ») laisse la place au nom et au chevron. */
  @container tete-colonne (max-width: 170px) {
    .indication {
      display: none;
    }
  }
  .colonne .chevron-replier {
    width: 16px;
    height: 16px;
    margin-left: auto;
  }
  .colonne .indication + .chevron-replier {
    margin-left: 0;
  }
  .colonne .replier[aria-expanded="true"] .chevron-replier {
    transform: rotate(90deg);
  }
  .colonne.reduite {
    /* Toute la hauteur de la rangée : on dépose à côté de n'importe quelle carte. */
    height: 100%;
    min-height: 240px;
    padding: 0;
  }
  .colonne.reduite .tete-repliable,
  .colonne.reduite .tete-repliable h2 {
    display: flex;
    flex: 1;
    align-items: stretch;
    padding: 0;
  }
  .colonne.reduite .tete-repliable .replier {
    flex-direction: column;
    flex-wrap: nowrap;
    justify-content: flex-start;
    gap: 12px;
    padding: 14px 0;
    border-radius: 14px;
  }
  .colonne.reduite .titre-panneau {
    order: 1;
    writing-mode: vertical-rl;
  }
  .colonne.reduite .chevron-replier {
    order: -1;
    margin-left: 0;
    transform: rotate(-90deg);
  }
  .colonne.reduite .nombre {
    font-size: 14px;
    font-weight: 700;
    color: var(--kf-texte);
  }

  /* Couloirs */
  .tete-couloir .replier {
    font-weight: 700;
  }
  .tete-couloir .replier .nom {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .tete-couloir .chevron-replier {
    width: 16px;
    height: 16px;
  }
  .compte-couloir {
    position: relative;
    display: flex;
    align-items: center;
    padding: 8px 10px;
    border-top: 1px solid var(--kf-bordure);
    font-size: 13px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }

  @media (prefers-reduced-motion: no-preference) {
    .chevron-replier {
      transition: transform 0.15s;
    }
  }
`,cu=e=>e??y,lu=g`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M2 3h12L9.5 8.5V13l-3-1.5v-3z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"></path>
</svg>`,uu=g`<svg class="chevron-filtrer" width="14" height="14" viewBox="0 0 18 18" aria-hidden="true">
  <path d="M4.5 7l4.5 4.5L13.5 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`,du=g`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path>
</svg>`,fu=g`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`;function pu(e){return e.querySelector(`[data-filtrer]`)}D(`kf-filtres`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},n:{type:Number},total:{type:Number},compteurSansFiltre:{type:String},_ouvert:{state:!0}};_focusPuce=null;constructor(){super(),this.n=0,this.total=0,this.compteurSansFiltre=``,this._ouvert=!1}willUpdate(e){let t=e.get(`vue`);t&&t.type!==this.vue.type&&(this._ouvert=!1)}updated(){let e=this.querySelector(`dialog.feuille-filtres`);if(e&&!e.open&&(P(e),e.querySelector(`h2`)?.focus()),this._focusPuce!==null){let e=this.querySelectorAll(`.puce-active`);(e[Math.min(this._focusPuce,e.length-1)]??pu(this))?.focus(),this._focusPuce=null}}_changer(e){this.ctx.action({type:`vue`,vue:e})}_retirer(e,t){this._focusPuce=t,e.critere===`mot`?this.ctx.action({type:`mot`,recherche:``}):this._changer(sc(this.vue,e))}_toutEffacer(){let e=rc(this.vue);e&&this.ctx.action(e)}_effacer(){this._toutEffacer(),pu(this)?.focus()}_fermer(){this._ouvert=!1,this.updateComplete.then(()=>pu(this)?.focus())}_criteres(e){let{etat:t,etroit:n,maintenant:r}=this.ctx,{type:i}=this.vue,a=w.filtrer,o=i===`globale`&&!n,s=(t,n)=>[...n.map(e=>({critere:t,valeur:e})),...e.filter(e=>e.critere===t&&t!==`etiquette`&&!n.includes(e.valeur))],c=[];return i!==`projet`&&!o&&c.push({cle:`projet`,titre:a.projet,choix:s(`projet`,ea(t).map(e=>e.id))}),i!==`personne`&&!o&&c.push({cle:`personne`,titre:a.personne,choix:[...s(`groupe`,ra(t).map(e=>e.id)),...s(`membre`,ta(t).map(e=>e.id)),{critere:`sansResponsable`,valeur:``}]}),c.push({cle:`priorite`,titre:a.priorite,choix:s(`priorite`,Ks)},{cle:`echeance`,titre:a.echeance,choix:s(`echeance`,qs)},{cle:`nature`,titre:a.nature,choix:s(`nature`,Js)},{cle:`etiquettes`,titre:a.etiquettes,choix:s(`etiquette`,lc(this.vue,t,r))}),c.filter(e=>e.choix.length)}_signe(e){let{etat:t}=this.ctx,n=e.critere===`projet`?t.projets.get(e.valeur):void 0;if(n)return g`<span class="pastille" style=${A({background:j(n.couleur)})}></span>`;let r=e.critere===`membre`?t.membres.get(e.valeur):void 0;return r?g`<kf-avatar .membre=${r} .taille=${24}></kf-avatar>`:y}_choixHtml(e){return this._criteres(e).map(t=>g`<div class="critere" role="group" aria-label=${t.titre} data-critere=${t.cle}>
        <span class="etiquette-filtre" aria-hidden="true">${t.titre}</span>
        <div class="groupe-puces">
          ${t.choix.map(t=>g`<button
              type="button"
              class="puce"
              data-valeur=${t.valeur}
              aria-pressed=${ac(e,t)?`true`:`false`}
              @click=${()=>this._changer(oc(this.vue,t))}
            >
              ${this._signe(t)}${cc(t,this.ctx.etat)}
            </button>`)}
        </div>
      </div>`)}_nomVue(){let{vue:e,ctx:t}=this;return Ai(e,t.acteur)?w.vues.mesTaches:e.type===`projet`?t.etat.projets.get(e.projets?.[0]??``)?.nom??w.vues.projet:w.vues[e.type]}_feuille(e){let t=w.filtrer;return g`<dialog
      class="feuille-filtres"
      aria-labelledby="titre-filtrer"
      @cancel=${e=>{e.preventDefault(),this._fermer()}}
      @click=${e=>pr(e)&&this._fermer()}
    >
      <div class="cadre-feuille-filtres">
        <div class="tete-filtres">
          <h2 id="titre-filtrer" tabindex="-1">${t.titre(this._nomVue())}</h2>
          <button type="button" class="lien-filtres" @click=${()=>this._toutEffacer()}>
            ${t.toutEffacer}
          </button>
          <button type="button" class="fermer-invisible" aria-label=${t.fermer} @click=${()=>this._fermer()}>
            ${t.fermer}
          </button>
        </div>
        <div class="corps-filtres">
          <label class="recherche">
            ${fu}
            <input
              type="search"
              placeholder=${t.mot}
              aria-label=${t.mot}
              .value=${this.vue.recherche}
              @input=${e=>this.ctx.action({type:`mot`,recherche:e.target.value})}
            />
          </label>
          ${this._choixHtml(e)}
        </div>
        <div class="pied-filtres">
          <span class="visuellement-cache" role="status">${e.length?t.compteur(this.n,this.total):``}</span>
          <button type="button" class="bouton primaire voir-filtres" @click=${()=>this._fermer()}>${t.voir(this.n)}</button>
        </div>
      </div>
    </dialog>`}render(){let{ctx:e}=this;if(!e.filtrable)return y;let t=w.filtrer,n=nc(this.vue),r=n.length,i=this._ouvert&&!e.etroit;return g`<button
        type="button"
        class="bouton-filtrer ${r?`actif`:``}"
        data-filtrer
        aria-label=${t.boutonLu(r)}
        aria-expanded=${this._ouvert?`true`:`false`}
        aria-haspopup=${cu(e.etroit?`dialog`:void 0)}
        aria-controls=${cu(i?`panneau-filtres`:void 0)}
        @click=${()=>this._ouvert=!this._ouvert}
      >
        ${lu}${t.bouton(r)}${e.etroit?y:uu}
      </button>
      <span class="compteur" role="status">${r?t.compteur(this.n,this.total):this.compteurSansFiltre}</span>
      ${i?g`<div class="panneau-filtres" id="panneau-filtres">${this._choixHtml(n)}</div>`:y}
      ${this._ouvert&&e.etroit?this._feuille(n):y}
      ${r?g`<div class="puces-actives" role="group" aria-label=${t.actifs}>
            ${n.map((n,r)=>{let i=cc(n,e.etat);return g`<button
                type="button"
                class="puce puce-active"
                aria-label=${t.retirer(i)}
                @click=${()=>this._retirer(n,r)}
              >
                <span class="nom-puce">${i}</span>${du}
              </button>`})}
            <button type="button" class="lien-filtres tout-effacer" @click=${()=>this._effacer()}>${t.toutEffacer}</button>
          </div>`:y}
      ${r&&!this.n&&!e.etroit?g`<p class="vide-filtres">${t.vide}</p>`:y}`}});var mu=`kanban_familial`,hu=[1e3,2e3,5e3,1e4,3e4],gu=class{connexion;observateur;horloge;_etat=`arrete`;_desabonner=null;_generation=0;_essais=0;_minuterie=null;_moi=null;auNomDe=null;_surPret=()=>this._pret();_surDeconnecte=()=>this._deconnecte();_surErreurReconnexion=()=>this._sessionExpiree();constructor(e,t,n=Ot){this.connexion=e,this.observateur=t,this.horloge=n}get etat(){return this._etat}demarrer(){this._etat===`arrete`&&(this.connexion.addEventListener(`ready`,this._surPret),this.connexion.addEventListener(`disconnected`,this._surDeconnecte),this.connexion.addEventListener(`reconnect-error`,this._surErreurReconnexion),this._essais=0,this._abonner())}arreter(){if(this._etat===`arrete`)return;this.connexion.removeEventListener(`ready`,this._surPret),this.connexion.removeEventListener(`disconnected`,this._surDeconnecte),this.connexion.removeEventListener(`reconnect-error`,this._surErreurReconnexion),this._annulerMinuterie(),this._generation+=1;let e=this._desabonner;this._desabonner=null,e&&e().catch(()=>void 0),this._changerEtat(`arrete`)}_changerEtat(e){this._etat!==e&&(this._etat=e,this.observateur.surEtat(e))}_reabonner(){let e=this._desabonner;this._abonner(!0),e?.().catch(()=>void 0)}async _abonner(e=!1){this._annulerMinuterie();let t=++this._generation;this._desabonner=null,!e&&this._etat!==`deconnecte`&&this._etat!==`indisponible`&&this._changerEtat(`connexion`);try{let e=await this.connexion.subscribeMessage(e=>{t===this._generation&&this._recevoir(e)},{type:`${mu}/subscribe`},{resubscribe:!1});if(t!==this._generation){e().catch(()=>void 0);return}this._desabonner=e}catch(e){if(t!==this._generation)return;let n=E(e);if(n===3){this._changerEtat(`deconnecte`);return}n===`not_loaded`&&this._changerEtat(`indisponible`),this._planifier()}}_recevoir(e){switch(e.type){case`instantane`:{let{type:t,...n}=e;this._essais=0,this._moi=n.moi,this.observateur.surInstantane(n),this._changerEtat(`abonne`);break}case`changements`:this.observateur.surChangements(e.changements),e.changements.some(e=>e.collection===`membre`||e.collection===`ecrans`)&&this._relireMoi();break;case`fin`:this._generation+=1,this._desabonner?.().catch(()=>void 0),this._desabonner=null,this._changerEtat(`indisponible`),this._planifier()}}async _relireMoi(){let e=this._generation;try{let t=await this.connexion.sendMessagePromise({type:`${mu}/tableau`});if(!t?.moi||this._etat===`arrete`)return;let n=this._moi;this._moi=t.moi,this.observateur.surMoi(t.moi),n!==null&&(n.profil!==t.moi.profil||n.membre_id!==t.moi.membre_id)&&e===this._generation&&this._reabonner()}catch{}}_planifier(){this._annulerMinuterie();let e=hu[Math.min(this._essais,hu.length-1)];this._essais+=1,this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this._abonner()},e)}_annulerMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}_pret(){this._etat!==`arrete`&&this._etat!==`session_expiree`&&(this._essais=0,this._abonner())}_deconnecte(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`deconnecte`))}_sessionExpiree(){this._etat!==`arrete`&&(this._generation+=1,this._desabonner=null,this._annulerMinuterie(),this._changerEtat(`session_expiree`))}async appel(e,t={}){let n={type:`${mu}/${e}`,...t};return this.auNomDe&&(n.au_nom_de=this.auNomDe),this.connexion.sendMessagePromise(n)}lecture(e){return this.connexion.sendMessagePromise({type:`${mu}/${e}`})}async commande(e,t){let n=await this.appel(e,t);return n?.ticket&&this.observateur.surTicket(n.ticket),n?.ticket}creer(e){return this.commande(`ticket/creer`,e)}modifier(e,t,n){return this.commande(`ticket/modifier`,{ticket_id:e,version:t,...n})}archiver(e){return this.commande(`ticket/archiver`,{ticket_id:e.id,version:e.version})}async supprimer(e){await this.appel(`ticket/supprimer`,{ticket_id:e.id,version:e.version})}deplacer(e,t,n,r,i={}){let a={ticket_id:e.id,version:e.version,statut:t};return n!==void 0&&(a.ordre=n),r!==void 0&&(a.attente=r),i.modeEnfants&&(a.mode_enfants=!0),this.commande(`ticket/deplacer`,a)}async verifier(e,t,n){let r={ticket_id:e.id,version:e.version,decision:t},i=n?.trim();t===`pas_encore`&&i&&(r.mot=i);let a=await this.appel(`ticket/verifier`,r);return a?.ticket&&this.observateur.surTicket(a.ticket),a}prendre(e){return this.commande(`ticket/prendre`,{ticket_id:e.id,version:e.version})}rendre(e){return this.commande(`ticket/rendre`,{ticket_id:e.id,version:e.version})}valider(e,t){let n={ticket_id:e.id,version:e.version};return t!==void 0&&(n.nature=t),this.commande(`ticket/valider`,n)}ecarter(e){return this.commande(`ticket/ecarter`,{ticket_id:e.id,version:e.version})}async archiverMembre(e,t=!0){await this.appel(`membre/archiver`,{membre_id:e,archive:t})}async archiverGroupe(e,t=!0){await this.appel(`groupe/archiver`,{groupe_id:e,archive:t})}async destinatairesNotifications(){return(await this.lecture(`notifications/destinataires`))?.destinataires??[]}async _recurrence(e,t){let n=await this.appel(`recurrence/${e}`,t);return n?.ticket&&this.observateur.surTicket(n.ticket),n}creerRecurrence(e){return this._recurrence(`creer`,e)}modifierRecurrence(e,t,n){return this._recurrence(`modifier`,{recurrence_id:e,version:t,...n})}activerRecurrence(e,t,n){return this._recurrence(`activer`,{recurrence_id:e,version:t,active:n})}async supprimerRecurrence(e,t){await this.appel(`recurrence/supprimer`,{recurrence_id:e,version:t})}apercuRecurrence(e){return this.connexion.sendMessagePromise({type:`${mu}/recurrence/apercu`,...e})}assigner(e,t,n){return this.commande(`ticket/assigner`,{ticket_id:e.id,version:e.version,assignes:t,groupe:n})}async proposerEnvie(e){let t=await this.appel(`envie/proposer`,{...e});return t?.ticket&&this.observateur.surTicket(t.ticket),t}creerEnvieProposee(e){return ul((e,t)=>this.appel(e,t),e)}modifierEnvieProposee(e,t,n){return dl((e,t)=>this.appel(e,t),e,t,n)}archiverEnvieProposee(e,t,n=!0){return fl((e,t)=>this.appel(e,t),e,t,n)}ordonnerEnviesProposees(e){return pl((e,t)=>this.appel(e,t),e)}async corrigerEtoiles(e,t,n){let r={membre_id:e,montant:t};return n&&(r.motif=n),(await this.appel(`etoiles/corriger`,r))?.etoiles}async journalEtoiles(e,t=20){let n={limite:t};return e&&(n.membre_id=e),(await this.appel(`etoiles/journal`,n))?.mouvements??[]}testerNotification(e){return this.connexion.sendMessagePromise({type:`${mu}/notifications/tester`,membre_id:e})}};function _u(e){return e.recalculer?.()??e}var vu=g`<span class="jauge-douce" aria-hidden="true"><span></span><span></span><span></span></span>`,yu=8e3;D(`kf-notifications`,class extends k{static properties={notifications:{attribute:!1}};surFermer=()=>void 0;constructor(){super(),this.notifications=[]}surSuspendre=()=>void 0;surReprendre=()=>void 0;_fermerBouton(e){return g`<button
      type="button"
      class="bouton-icone"
      aria-label=${w.notifications.fermer}
      @click=${()=>this.surFermer(e.id)}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
      </svg>
    </button>`}_texte(e){let{titre:t,texte:n}=_u(e);return g`<span class="texte">${t?g`<strong>${t}</strong>`:y}<span>${n}</span></span>`}_info(e){return g`<div
      class="notification info"
      data-notification=${e.id}
      @pointerenter=${()=>this.surSuspendre(e.id)}
      @pointerleave=${()=>this.surReprendre(e.id)}
      @focusin=${()=>this.surSuspendre(e.id)}
      @focusout=${t=>{let n=t.relatedTarget;n&&t.currentTarget.contains(n)||this.surReprendre(e.id)}}
    >
      ${this._texte(e)}
      ${e.action?g`<button
            type="button"
            class="action-notification"
            @click=${()=>{let t=e.action;this.surFermer(e.id),t?.faire()}}
          >
            ${typeof e.action.libelle==`function`?e.action.libelle():e.action.libelle}
          </button>`:this._fermerBouton(e)}
    </div>`}render(){let e=this.notifications.filter(e=>!e.info),t=this.notifications.filter(e=>e.info);return g`<div class="notifications" role="alert" aria-live="assertive" aria-label=${w.notifications.region}>
        ${X(e,e=>e.id,e=>g`<div class="notification ${e.doux?`douce`:``}">
            ${e.doux?vu:y}
            ${this._texte(e)} ${this._fermerBouton(e)}
          </div>`)}
      </div>
      <div class="notifications-info" role="status" aria-live="polite" aria-label=${w.notifications.regionInfo}>
        ${X(t,e=>e.id,e=>this._info(e))}
      </div>`}}),D(`kf-apercu`,class extends k{static properties={ctx:{attribute:!1},ticket:{attribute:!1},_regle:{state:!0}};surFermer=()=>void 0;lireRegle=null;lienEdition=null;surLienEdition=()=>void 0;constructor(){super(),this._regle=null}firstUpdated(){P(this.querySelector(`dialog`)),this.querySelector(`button.fermer`)?.focus(),this._lireRegle()}async _lireRegle(){let e=this.ticket.recurrence_id;if(e&&this.lireRegle&&this.ctx.etat.recurrences.has(e))try{let t=await this.lireRegle(e);this.isConnected&&(this._regle=t)}catch{}}_ligneRecurrence(){let e=this.ticket,t=e.recurrence_id?this.ctx.etat.recurrences.get(e.recurrence_id):void 0;if(!t)return y;let n=w.recurrence,r=[n.ticketRecurrent];e.occurrence&&r.push(n.carteNumeroCourt(e.occurrence));let i=this._regle,a=i?.carte_ouverte===e.id,o=vs(t,e,i,this.ctx.etat);return t.active?o?r.push(o):a&&i?.terminee&&r.push(n.derniereFois):r.push(t.terminee_le?n.terminee:n.arretee),g`<p class="ligne-recurrence">${js}<span>${r.join(` · `)}</span></p>`}_fermer=e=>{e?.preventDefault(),this.surFermer()};_actions(){let{etat:e,acteur:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket;if(!n)return y;let a=r.has(i.id),o=yi(t,i,e,z),s=t.ecranPartage,c=[];return hi(t,i,e)&&c.push(g`<button
        type="button"
        class="bouton primaire"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`prendre`,ticketId:i.id})}
      >
        ${s?w.actions.prendreEcran:w.actions.prendre}
      </button>`),gi(t,i)&&c.push(g`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`rendre`,ticketId:i.id})}
      >
        ${s?w.actions.rendreEcran:w.actions.rendre}
      </button>`),_i(t,i)&&c.push(g`<button
        type="button"
        class="bouton succes"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`valider`,ticketId:i.id})}
      >
        ${w.actions.valider}
      </button>`),vi(t,i)&&c.push(g`<button
        type="button"
        class="bouton"
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`ecarter`,ticketId:i.id})}
      >
        ${w.actions.ecarter}
      </button>`),g`${o.length?g`<div role="group" aria-label=${w.actions.deplacerVers} class="deplacer-vers">
            <span class="etiquette-filtre">${w.actions.deplacerVers}</span>
            <div class="groupe-puces">
              ${o.map(e=>g`<button
                  type="button"
                  class="puce"
                  data-statut=${e}
                  ?disabled=${a}
                  @click=${()=>this.ctx.action({type:`deplacer`,ticketId:i.id,statut:e})}
                >
                  <span class="pastille" style=${A({background:Gn[e]})}></span>${w.colonnes[e]}
                </button>`)}
            </div>
          </div>`:y}
      ${c.length?g`<div class="boutons" style="justify-content:flex-start">${c}</div>`:y}`}render(){let{etat:e,maintenant:t}=this.ctx,n=this.ticket,r=e.projets.get(n.projet),i=n.groupe?e.groupes.get(n.groupe):void 0,a=n.cree_par?e.membres.get(n.cree_par):void 0,o=Ut(n,t),s=M(n.picto),c=this.ctx.acteur.profil===`parent`;return g`<dialog
      class=${this.ctx.etroit?`plein-ecran`:``}
      aria-labelledby="kf-titre-apercu"
      @cancel=${this._fermer}
      @click=${e=>pr(e)&&this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-apercu">
          ${s===`emoji`?g`<span class="picto" aria-hidden="true">${n.picto}</span>`:s===`mdi`&&n.picto?g`<kf-icone class="picto" .icone=${n.picto} .repli=${n.picto.slice(4)}></kf-icone>`:y}${n.titre}
        </h2>
        <dl class="champs-apercu">
          <dt>${w.apercu.projet}</dt>
          <dd>
            <span class="pastille" style=${A({background:j(r?.couleur)})}></span>
            ${r?.nom??w.carte.projetInconnu}
          </dd>
          <dt>${w.apercu.statut}</dt>
          <dd>
            <span class="pastille" style=${A({background:Gn[n.statut]})}></span>
            ${w.colonnes[n.statut]}
          </dd>
          <dt>${n.assignes.length||!i?w.apercu.assignes:w.apercu.groupe}</dt>
          <dd class="assignes">
            ${n.assignes.length?n.assignes.map(t=>{let n=e.membres.get(t);return g`<span class="qui" style="font-size:14px"
                    ><kf-avatar .membre=${n} .taille=${24}></kf-avatar>${n?.prenom??`?`}</span
                  >`}):n.groupe?w.apercu.groupeAPrendre(i?.nom??n.groupe):w.apercu.personne}
          </dd>
          <dt>${w.fiche.nature}</dt>
          <dd class="nature-apercu">
            ${n.nature===`coup_de_main`?w.natures.coupDeMainEtoile:w.natures.obligatoire}
            ${c?y:g`<span class="mention">· ${w.natures.choisiParUnParent}</span>`}
          </dd>
          <dt>${w.apercu.priorite}</dt>
          <dd>
            ${w.apercu.priorites[n.priorite]}
            ${n.priorite===`haute`?g`<span class="prioritaire">${w.carte.prioritaire}</span>`:y}
          </dd>
          ${n.echeance?g`<dt>${w.apercu.echeance}</dt>
                <dd class=${o?`echeance en-retard`:``}>
                  ${$t(n.echeance,t)}
                  ${o?g`· ${w.carte.enRetard}`:y}
                </dd>`:y}
          ${n.attente?g`<dt>${w.apercu.attente}</dt>
                <dd>${n.attente.motif}</dd>
                ${n.attente.relance_le?g`<dt>${w.apercu.relance}</dt>
                      <dd class=${en(n,t)?`relance-echue`:``}>
                        ${Yt(n.attente.relance_le)}
                        ${en(n,t)?g`· ${w.apercu.aRelancer}`:y}
                      </dd>`:y}`:y}
          ${n.etiquettes.length?g`<dt>${w.apercu.etiquettes}</dt>
                <dd>${n.etiquettes.map(e=>g`<span class="groupe-a-prendre">${e}</span>`)}</dd>`:y}
        </dl>
        ${this._ligneRecurrence()}
        ${n.description?g`<div>
              <span class="etiquette-filtre">${w.apercu.description}</span>
              <div class="description"><kf-markdown .texte=${n.description}></kf-markdown></div>
            </div>`:y}
        <div class="historique">
          ${a?n.statut===`idee`?g`${w.carte.proposeePar(a.prenom)} · `:g`${w.apercu.creePar(a.prenom)} · `:n.cree_par_systeme?g`<span class="cree-par-automatisation"
                    >${n.recurrence_id?w.recurrence.creeeParLaRepetition:w.apercu.creeParAutomatisation}</span
                  >
                  · `:y}
          ${w.apercu.creeLe(Zt(n.cree_le))} ·
          ${w.apercu.majLe(Zt(n.maj_le))}
          ${n.statut===`fait`&&n.fait_le?g` · ${w.apercu.faitLe(Zt(n.fait_le))}`:y}
        </div>
        ${this._actions()}
        <div class="boutons">
          ${this.lienEdition?g`<a
                class="bouton primaire lien-edition"
                href=${this.lienEdition}
                @click=${e=>{e.preventDefault(),this.lienEdition&&this.surLienEdition(this.lienEdition)}}
                >${w.carteMurale.modifierDansKanban}</a
              >`:y}
          <button type="button" class="bouton fermer" @click=${this._fermer}>${w.actions.fermer}</button>
        </div>
      </div>
    </dialog>`}});function bu(e,t,n){let r=new Set(e??n);r.has(t)?r.delete(t):r.add(t);let i=n.filter(e=>r.has(e));return i.length===0||i.length===n.length?null:i}D(`kf-barre-filtres`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},compteur:{type:String},n:{type:Number},total:{type:Number}};constructor(){super(),this.compteur=``,this.n=0,this.total=0}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}_basculerProjet(e,t){let{projets:n}=this.vue,r=this.ctx.filtrable?(n??[]).filter(e=>!t.includes(e)):[];this._changer({projets:bu(n,e,[...t,...r])})}_basculerPersonne(e,t=``){this.ctx.action({type:`vue`,vue:oc(this.vue,{critere:e,valeur:t})})}render(){let{etat:e,filtrable:t}=this.ctx,n=ea(e),r=n.map(e=>e.id),i=new Set(this.vue.projets??r),a=ta(e),o=a.map(e=>e.id),s=this.vue.groupe===null?this.vue.membres:null,c=Ii(this.vue),l=!c.membres.length&&!c.groupes.length&&!c.sansResponsable,u=[[`aucun`,w.filtres.aucun],[`projet`,w.filtres.projet],[`personne`,w.filtres.personne]];return g`<div class="filtres" role="group" aria-label=${w.filtres.groupe}>
      <span class="etiquette-filtre">${w.filtres.projets}</span>
      <div class="groupe-puces">
        ${n.map(e=>g`<button
            type="button"
            class="puce"
            aria-pressed=${i.has(e.id)?`true`:`false`}
            @click=${()=>this._basculerProjet(e.id,r)}
          >
            <span class="pastille" style=${A({background:j(e.couleur)})}></span>${e.nom}
          </button>`)}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${w.filtres.personnes}</span>
      <div class="groupe-puces">
        <button
          type="button"
          class="puce"
          aria-pressed=${l?`true`:`false`}
          @click=${()=>this.ctx.action({type:`vue`,vue:$s(this.vue,{membres:[],groupes:[],sansResponsable:!1})})}
        >
          ${w.filtres.toutLeMonde}
        </button>
        ${ra(e).map(e=>g`<button
            type="button"
            class="puce"
            aria-pressed=${c.groupes.includes(e.id)?`true`:`false`}
            @click=${()=>t?this._basculerPersonne(`groupe`,e.id):this._changer({groupe:e.id,membres:null})}
          >
            ${e.nom}
          </button>`)}
        ${a.map(e=>g`<button
            type="button"
            class="puce avatar-seul"
            aria-label=${e.prenom}
            title=${e.prenom}
            aria-pressed=${s?.includes(e.id)?`true`:`false`}
            @click=${()=>t?this._basculerPersonne(`membre`,e.id):this._changer({groupe:null,membres:bu(s??[],e.id,o)??null})}
          >
            <kf-avatar .membre=${e} .taille=${32}></kf-avatar>
          </button>`)}
        ${t?g`<button
              type="button"
              class="puce"
              aria-pressed=${c.sansResponsable?`true`:`false`}
              @click=${()=>this._basculerPersonne(`sansResponsable`)}
            >
              ${w.personne.sansResponsable}
            </button>`:y}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${w.filtres.regrouper}</span>
      <div class="segment">
        ${u.map(([e,t])=>g`<button
            type="button"
            aria-pressed=${this.vue.regroupement===e?`true`:`false`}
            @click=${()=>this._changer({regroupement:e})}
          >
            ${t}
          </button>`)}
      </div>
      ${t?g`<kf-filtres
            .ctx=${this.ctx}
            .vue=${this.vue}
            .n=${this.n}
            .total=${this.total}
            .compteurSansFiltre=${this.compteur}
          ></kf-filtres>`:g`<span class="compteur">${this.compteur}</span>`}
    </div>`}}),D(`kf-confirmation`,class extends k{static properties={titreTicket:{type:String}};surConfirmer=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.titreTicket=``}firstUpdated(){P(this.querySelector(`dialog`)),this.querySelector(`button.annuler`)?.focus()}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){return g`<dialog
      role="alertdialog"
      aria-labelledby="kf-titre-confirmation"
      @cancel=${this._annuler}
      @click=${e=>pr(e)&&this._annuler()}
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
    </dialog>`}}),D(`kf-dialogue-attente`,class extends k{static properties={ticket:{attribute:!1},aujourdhui:{type:String},_motif:{state:!0},_relance:{state:!0}};surValider=()=>void 0;surAnnuler=()=>void 0;constructor(){super(),this.aujourdhui=``,this._motif=``,this._relance=``}firstUpdated(){P(this.querySelector(`dialog`)),this.querySelector(`input[name=motif]`)?.focus()}_valider(e){e.preventDefault();let t=this._motif.trim();!t||t.length>200||this.surValider({motif:t,relance_le:this._relance||null})}_annuler=e=>{e?.preventDefault(),this.surAnnuler()};render(){let e=this._motif.trim().length===0;return g`<dialog
      aria-labelledby="kf-titre-attente"
      @cancel=${this._annuler}
      @click=${e=>pr(e)&&this._annuler()}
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
    </dialog>`}});function xu(e,t){let n=e=>t.membres.get(e)?.role===`enfant`;return!!(e.assignes.some(n)||e.groupe&&t.groupes.get(e.groupe)?.membres.some(n))}function Su(e,t){return e.envie||t.reglages.etoiles_actives===!1||!xu(e,t)?null:e.nature===`coup_de_main`?`etoile`:`epingle`}function Cu(e,t){return Su(e,t)===`etoile`}function wu(e,t=22){if(e<=0)return y;let n=w.enfants.verification;return g`<span class="pastille-attente" role="img" aria-label=${n.enAttente(e)} title=${n.enAttente(e)} data-attente=${e}
    >${Ea(t)}<span class="plus-attente">${w.carte.plus(e)}</span>${W(t)}</span
  >`}function Tu(e,t,n){if(!e||!e.mot)return y;let{mot:r,parent:i}=e;return g`<span class="mot-parent" role="note" aria-label=${i?n.motDe(i.prenom,r):n.motParent(r)}>
    ${i?g`<kf-avatar .membre=${i} .taille=${t}></kf-avatar>`:g`<kf-avatar .membre=${null} .taille=${t} .texte=${`?`}></kf-avatar>`}
    <span class="bulle-mot" aria-hidden="true">${r}</span>
  </span>`}var Eu=g`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="2" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
  <rect x="7" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
</svg>`,Du=g`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="1.5" y="2.5" width="9" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="none"></rect>
  <path d="M1.5 5h9M4 1v3M8 1v3" stroke="currentColor" stroke-width="1.3"></path>
</svg>`,Ou=g`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <path d="M6 1l5 9H1z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"></path>
  <path d="M6 5v2.2M6 8.6v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path>
</svg>`,ku=g`<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;D(`kf-carte`,class extends k{static properties={ctx:{attribute:!1},ticket:{attribute:!1},couloir:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean},prendre:{type:Boolean},fixe:{type:Boolean}};constructor(){super(),this.couloir=``,this.membreCouloir=null,this.perso=!1,this.prendre=!1,this.fixe=!1}_action(e,t){t.stopPropagation(),this.ctx.action({type:e,ticketId:this.ticket.id})}_ouvrir(){this.ctx.action({type:`apercu`,ticketId:this.ticket.id})}_surClic(e){e.target.closest(`button`)||this.querySelector(`[data-glisser]`)||this._ouvrir()}_surTouche(e){e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),this._ouvrir())}_avatars(){let{etat:e}=this.ctx,t=this.ticket;if(t.assignes.length===0)return t.groupe?g`<span class="groupe-a-prendre">${e.groupes.get(t.groupe)?.nom??t.groupe} · ${w.carte.aPrendre}</span>`:y;let n=t.assignes.slice(0,3),r=t.assignes.length-n.length,i=t.assignes.map(t=>e.membres.get(t)?.prenom??`?`).join(`, `);return g`<span class="avatars" title=${i}>
      ${n.map(t=>{let n=e.membres.get(t);return n?g`<kf-avatar .membre=${n} .taille=${28}></kf-avatar>`:y})}
      ${r>0?g`<span class="plus">${w.carte.plus(r)}</span>`:y}
      <span class="visuellement-cache">${i}</span>
    </span>`}_picto(){let e=this.ticket,t=M(e.picto);if(t===`emoji`)return g`<span class="picto" aria-hidden="true">${e.picto}</span>`;if(t===`mdi`&&e.picto)return g`<kf-icone class="picto" .icone=${e.picto} .repli=${e.picto.slice(4)}></kf-icone>`;let n=this.ctx.etat.projets.get(e.projet);return n?g`<kf-icone class="picto picto-projet" .icone=${n.icone}></kf-icone>`:y}_echeance(){let e=this.ticket,{maintenant:t}=this.ctx;if(e.statut===`fait`)return e.fait_le?g`<span class="echeance">${w.carte.faitLe(Xt(e.fait_le))}</span>`:y;if(!e.echeance)return y;if(Ut(e,t)){let t=Yt(e.echeance.date),n=e.echeance.heure?w.temps.aHeure(t,e.echeance.heure):t;return g`<span class="echeance en-retard">${Ou}${w.carte.enRetard} · ${n}</span>`}return g`<span class="echeance">${Du}${$t(e.echeance,t)}</span>`}render(){let{etat:e,acteur:t,actif:n,enEnvoi:r,glisse:i}=this.ctx,a=this.ticket,o=e.projets.get(a.projet),s=r.has(a.id),c=!this.fixe&&n&&!s&&!i&&ui(t,a,a.statut),l=a.statut===`idee`,u=[`carte`,l?`idee`:``,a.statut===`fait`?`faite`:``,s?`envoi`:``,i?.ticketId===a.id?`source`:``,e.derniersCrees.has(a.id)?`depuis-modele`:``,Ss(a)?`a-verifier`:``,Cs(a)?`a-refaire`:``].filter(Boolean).join(` `),d=a.cree_par?e.membres.get(a.cree_par):void 0,f=this.membreCouloir===null?[]:a.assignes.filter(e=>e!==this.membreCouloir).map(t=>e.membres.get(t)?.prenom).filter(e=>!!e),p=!n||s,m=Ss(a),ee=Cs(a),te=t.ecranPartage,ne=l&&_i(t,a),re=this.perso&&gi(t,a),ie=this.prendre&&hi(t,a,e),ae=l&&a.assignes.length===0?y:this._avatars(),oe=this._echeance(),se=a.recurrence_id?g`<span
          class="recurrent"
          role="img"
          aria-label=${w.recurrence.ticketRecurrent}
          title=${w.recurrence.ticketRecurrent}
          >${ku}</span
        >`:y,ce=ae===y&&oe===y&&se===y?null:g`${ae} ${se}${oe}`;return g`<article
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
        <span class="pastille" style=${A({background:j(o?.couleur)})}></span>
        ${o?.nom??w.carte.projetInconnu}
        ${a.priorite===`haute`?g`<span class="prioritaire">${w.carte.prioritaire}</span>`:y}
        ${e.derniersCrees.has(a.id)?g`<span class="pastille-modele">${w.modeles.depuisModele}</span>`:y}
        ${ee?g`<span class="badge-a-refaire">${ka(12)}${w.verification.aRefaire}</span>`:y}
      </span>
      <span class="ligne-titre-carte"
        >${this._picto()}<span class="titre">${a.titre}</span>${m?g`<span class="marque-verifier" role="img" aria-label=${w.verification.marque} title=${w.verification.marque}
              >${Ea(16)}${W(16)}</span
            >`:Cu(a,e)?g`<span class="etoile" role="img" aria-label=${w.natures.etoile} title=${w.natures.etoileTitre}
                >★</span
              >`:y}</span
      >
      ${ee?Tu(Os(a,e),24,w.verification):y}
      ${a.statut===`en_attente`&&a.attente?g`<span class="attente"
            >${Eu}<span
              >${a.attente.motif}${a.attente.relance_le&&!en(a,this.ctx.maintenant)?` · ${w.carte.relance(Yt(a.attente.relance_le))}`:``}</span
            ></span
          >`:y}
      ${a.attente?.relance_le&&en(a,this.ctx.maintenant)?g`<span class="relance-echue">${w.carte.aRelancer(Yt(a.attente.relance_le))}</span>`:y}
      ${l?g`<span class="mention">
            ${d?g`<kf-avatar .membre=${d} .taille=${24}></kf-avatar>
                  ${w.carte.proposeePar(d.prenom)}`:w.carte.ideeProposee}
          </span>`:y}
      ${ce?g`<span class="pied">${ce}</span>`:y}
      ${f.length?g`<span class="mention">${w.carte.avec(f.join(`, `))}</span>`:y}
      ${ne||re||ie?g`<span class="actions-carte">
            ${ne?g`<button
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
                  </button>`:y}
            ${re?g`<button
                  type="button"
                  class="bouton petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`rendre`,e)}
                >
                  ${te?w.actions.rendreEcran:w.actions.rendre}
                </button>`:y}
            ${ie?g`<button
                  type="button"
                  class="bouton primaire petit"
                  ?disabled=${p}
                  @click=${e=>this._action(`prendre`,e)}
                >
                  ${te?w.actions.prendreEcran:w.actions.prendre}
                </button>`:y}
          </span>`:y}
    </article>`}}),D(`kf-a-prendre`,class extends k{static properties={ctx:{attribute:!1},groupe:{attribute:!1},tickets:{attribute:!1}};constructor(){super(),this.tickets=[]}render(){let e=w.personne.aPrendre(this.groupe.nom),t=this.ctx.panneaux,n=`prendre:${this.groupe.id}`,r=g`<span class="aide">${w.personne.aPrendreAide}</span>`,i=g`<div class="liste">
      ${X(this.tickets,e=>e.id,e=>g`<kf-carte
          .ctx=${this.ctx}
          .ticket=${e}
          .couloir=${n}
          .prendre=${!0}
          .fixe=${!0}
        ></kf-carte>`)}
    </div>`;return t?g`<section class="bloc bloc-a-prendre${K(t,n)}" aria-label=${e}>
      ${q(t,{id:n,classe:`tete-colonne`,titreId:`kf-titre-prendre-${this.groupe.id}`,titre:e,nombre:g`<span class="nombre">${this.tickets.length}</span>`})}
      ${J(t,n,g`${r} ${i}`)}
    </section>`:g`<section class="bloc" aria-label=${e}>
        <div>
          <h2>${e}</h2>
          ${r}
        </div>
        ${i}
      </section>`}}),D(`kf-a-valider`,class extends k{static properties={ctx:{attribute:!1},idees:{attribute:!1}};constructor(){super(),this.idees=[]}render(){let e=ru(this.idees),t=this.ctx.panneaux,n=`a-valider`,r=`kf-titre-a-valider`,i=w.personne.aValider,a=g`<span class="nombre">${e.length}</span>`,o=e.length?au(e,this.ctx.etat):w.personne.rienAValider,s=nu(this.ctx);return g`<section class="a-valider bloc${K(t,n)}" aria-labelledby=${r}>
      ${q(t,{id:n,classe:`tete-colonne`,titreId:r,titre:i,nombre:a,resume:o,actions:s})}
      ${J(t,n,g`${e.length===0?g`<span class="aide">${w.personne.rienAValider}</span>`:y}
        ${X(e,e=>e.id,e=>g`<kf-ligne-a-valider .ctx=${this.ctx} .ticket=${e}></kf-ligne-a-valider>`)}`)}
    </section>`}});function Au(e,t){let n=/* @__PURE__ */ new Set,r=[];for(let i of e)for(let e of Ts(i,t.etat))n.has(e.id)||(n.add(e.id),r.push(e.prenom));return r}D(`kf-ligne-a-verifier`,class extends k{static properties={ctx:{attribute:!1},ticket:{attribute:!1},ouvert:{type:Boolean},_refus:{state:!0},_mot:{state:!0}};_focaliser=!1;constructor(){super(),this.ouvert=!1,this._refus=!1,this._mot=``}willUpdate(e){e.has(`ouvert`)&&this.ouvert&&!this._refus&&(this._refus=!0,this._focaliser=!0)}updated(){if(!this._focaliser)return;this._focaliser=!1;let e=this.querySelector(`textarea`);e?.focus(),e?.scrollIntoView?.({block:`center`})}_desactive(){let{actif:e,enEnvoi:t,acteur:n}=this.ctx;return!e||t.has(this.ticket.id)||n.profil!==`parent`}_valider(){this.ctx.action({type:`verifier`,ticketId:this.ticket.id,decision:`valider`})}_ouvrirRefus(){this._refus=!0,this._focaliser=!0}_annulerRefus(){this._refus=!1,this._mot=``,this.updateComplete.then(()=>this.querySelector(`button.pas-encore`)?.focus())}_renvoyer(e){if(e.preventDefault(),this._desactive())return;let t=this._mot.trim().slice(0,200);this.ctx.action({type:`verifier`,ticketId:this.ticket.id,decision:`pas_encore`,...t?{mot:t}:{}})}_picto(){let e=this.ticket,t=M(e.picto);return t===`emoji`?g`<span class="picto" aria-hidden="true">${e.picto}</span>`:t===`mdi`&&e.picto?g`<kf-icone class="picto" .icone=${e.picto} .repli=${e.picto.slice(4)}></kf-icone>`:y}_formulaire(e,t){let n=w.verification,r=this._desactive(),i=`kf-mot-${this.ticket.id}`;return g`<form class="refus-verifier" @submit=${this._renvoyer}>
      <label class="libelle-mot" for=${i}>${n.motPour(e)}</label>
      <textarea
        id=${i}
        class="champ mot-verifier"
        rows="2"
        maxlength=${200}
        placeholder=${n.motExemple}
        .value=${this._mot}
        @input=${e=>this._mot=e.target.value}
      ></textarea>
      <p class="aide aide-refus">${n.aideRefus}</p>
      ${t.length?g`<p class="aide aide-mixte">${n.aideMixte(t.map(e=>e.prenom))}</p>`:y}
      <div class="actions-refus">
        <button type="button" class="bouton retour-refus" @click=${()=>this._annulerRefus()}>
          ${n.retourFormulaire}
        </button>
        <button type="submit" class="bouton primaire renvoyer" ?disabled=${r}>
          ${this.ctx.enEnvoi.has(this.ticket.id)?n.envoi:n.renvoyer}
        </button>
      </div>
    </form>`}render(){let{etat:e,maintenant:t}=this.ctx,n=this.ticket,r=w.verification,i=Ts(n,e),a=i.map(e=>e.prenom),o=n.verification?.etat===`a_verifier`?n.verification.depuis:``,s=e.projets.get(n.projet),c=this._desactive();return g`<article class="ligne-verifier ${this._refus?`refus`:``}" data-ticket=${n.id}>
      <div class="haut-verifier">
        <span class="avatars-verifier">
          ${i.length?i.map(e=>g`<kf-avatar .membre=${e} .taille=${40}></kf-avatar>`):g`<kf-avatar .membre=${null} .taille=${40} .texte=${`?`} .pointille=${!0}></kf-avatar>`}
        </span>
        <span class="corps-verifier">
          <span class="qui-verifier">${r.qui(a,As(o,t))}</span>
          <button
            type="button"
            class="titre-verifier"
            @click=${()=>this.ctx.action({type:`apercu`,ticketId:n.id})}
          >
            ${this._picto()}<span class="titre">${n.titre}</span
            ><span class="etoile-verifier" role="img" aria-label=${r.marque} title=${r.marque}>${Ea(18)}</span>
          </button>
          <span class="projet-verifier">
            <span class="pastille" style=${A({background:j(s?.couleur)})}></span>
            ${s?.nom??w.carte.projetInconnu}
          </span>
        </span>
      </div>
      ${this._refus?this._formulaire(a,ks(n,e)):g`<div class="actions-verifier">
            <button type="button" class="bouton valider-verif" ?disabled=${c} @click=${()=>this._valider()}>
              ${H(18)}${r.valider}
            </button>
            <button type="button" class="bouton pas-encore" ?disabled=${c} @click=${()=>this._ouvrirRefus()}>
              ${r.pasEncore}
            </button>
          </div>`}
    </article>`}}),D(`kf-coups-a-verifier`,class extends k{static properties={ctx:{attribute:!1},ouvert:{attribute:!1}};surRetour=()=>void 0;constructor(){super(),this.ouvert=null}render(){let e=w.verification,t=ws(this.ctx.etat.tickets.values()),n=Au(t,this.ctx);return g`<section class="coups-a-verifier" aria-labelledby="kf-titre-a-verifier">
      <div class="tete-idee tete-verifier">
        <button type="button" class="bouton" @click=${()=>this.surRetour()}>← ${e.retour}</button>
        <h1 id="kf-titre-a-verifier">${e.titre}</h1>
        <span class="nombre nombre-verifier" aria-label=${e.nombre(t.length)}>${t.length}</span>
      </div>
      ${t.length?g`<p class="intro-verifier">${e.intro(n)}</p>
            <div class="liste-a-verifier">
              ${X(t,e=>e.id,e=>g`<kf-ligne-a-verifier .ctx=${this.ctx} .ticket=${e} .ouvert=${e.id===this.ouvert}></kf-ligne-a-verifier>`)}
            </div>`:g`<p class="vide-verifier" role="status">${e.vide}</p>`}
      <p class="note-verifier">${e.note}</p>
    </section>`}}),D(`kf-a-verifier`,class extends k{static properties={ctx:{attribute:!1}};render(){let e=w.verification,t=ws(this.ctx.etat.tickets.values());if(!t.length)return y;let n=Au(t,this.ctx),r=this.ctx.panneaux,i=`a-verifier`,a=`kf-titre-bloc-a-verifier`,o=g`<span class="nombre">${t.length}</span>`;return g`<section class="bloc a-verifier${K(r,i)}" aria-labelledby=${a}>
      ${q(r,{id:i,classe:`tete-colonne`,titreId:a,titre:e.titre,nombre:o,resume:n.join(`, `)})}
      ${J(r,i,g`<p class="intro-verifier">${e.intro(n)}</p>
          ${X(t,e=>e.id,e=>g`<kf-ligne-a-verifier .ctx=${this.ctx} .ticket=${e}></kf-ligne-a-verifier>`)}`)}
    </section>`}});function ju(e,t){if(e.sansCreation||!Si(e.acteur,e.etat,[t]).length)return y;let n=e.acteur.profil===`parent`?w.creation.plusColonne(w.colonnes[t]):t===`idee`?w.creation.ideeColonne:w.creation.plusColonne(w.colonnes[t]);return g`<button
    type="button"
    class="bouton-plus"
    data-creer=${t}
    aria-label=${n}
    title=${n}
    ?disabled=${!e.actif}
    @click=${()=>e.action({type:`creer`,statut:t})}
  >
    +
  </button>`}D(`kf-colonne`,class extends k{static properties={ctx:{attribute:!1},statut:{type:String},tickets:{attribute:!1},zone:{type:String},couloir:{type:String},cellule:{type:Boolean},indication:{type:String},membreCouloir:{attribute:!1},perso:{type:Boolean},reduite:{type:Boolean}};constructor(){super(),this.tickets=[],this.zone=``,this.couloir=``,this.cellule=!1,this.indication=``,this.membreCouloir=null,this.perso=!1,this.reduite=!1}_tete(e){let{ctx:t,statut:n,reduite:r}=this,i=w.panneaux,a=w.colonnes[n],o=t.panneaux,s=g`<span
      class="pastille grande"
      style=${A({background:Gn[n]})}
    ></span>`,c=g`<span class="nombre">${this.tickets.length}</span>`,l=this.indication&&!r?g`<span class="indication">${this.indication}</span>`:y;if(!o)return g`<div class="tete-colonne">
        ${s}
        <h2>${a}</h2>
        ${c} ${l} ${ju(t,n)}
      </div>`;let u=`colonne:${n}`,d=r?i.ouvrirColonne(a,i.tickets(this.tickets.length)):i.reduireColonne(a);return g`<div class="tete-colonne tete-repliable">
      <h2>
        <button
          type="button"
          class="replier"
          data-replier=${u}
          aria-expanded=${r?`false`:`true`}
          title=${r&&e?w.erreurs.limiteMessage(t.etat.reglages.limite_en_cours):d}
          @click=${()=>o.basculer(u)}
        >
          ${s} <span class="titre-panneau">${a}</span> ${c} ${l} ${Wc}
        </button>
      </h2>
      ${r?y:ju(t,n)}
    </div>`}render(){let{ctx:e,statut:t,tickets:n}=this,r=e.glisse,i=!!r?.zonesInterdites.has(this.zone),a=r?.cible?.zoneId===this.zone,o=null,s=!1;if(a&&r?.cible){let e=n.filter(e=>e.id!==r.ticketId);r.cible.index>=e.length?s=!0:o=e[r.cible.index].id}let c=w.colonnes[t],l=t===`en_cours`&&e.actif&&fi(e.acteur,e.etat);return g`<section
      class=${[`colonne`,this.cellule?`cellule`:``,this.reduite?`reduite`:``,i?`interdite`:``,a?`survolee`:``].filter(Boolean).join(` `)}
      aria-label=${c}
      data-zone=${this.zone}
      data-statut=${t}
      data-couloir=${this.couloir}
      ?data-defile=${!this.reduite}
      ?data-onglet=${this.reduite}
    >
      ${this.cellule?y:this._tete(l)} ${this.reduite?y:this._contenu(l,o,s)}
    </section>`}_contenu(e,t,n){let{ctx:r,tickets:i}=this;return g`${e?g`<span class="message-limite" role="note"
            >${w.erreurs.limiteMessage(r.etat.reglages.limite_en_cours)}</span
          >`:y}
      ${X(i,e=>`${this.couloir}:${e.id}`,e=>g`${t===e.id?g`<div class="emplacement" aria-hidden="true"></div>`:y}
          <kf-carte
            .ctx=${r}
            .ticket=${e}
            .couloir=${this.couloir}
            .membreCouloir=${this.membreCouloir}
            .perso=${this.perso}
          ></kf-carte>`)}
      ${n?g`<div class="emplacement" aria-hidden="true"></div>`:y}`}});function Mu(e,t){return t===`idee`?w.indications.idee:t===`fait`&&e.etat.reglages.archiver_fait?w.indicationFait(e.etat.reglages.archiver_fait_apres_jours):``}D(`kf-tableau`,class extends k{static properties={ctx:{attribute:!1},tickets:{attribute:!1},couloirs:{attribute:!1},statuts:{attribute:!1}};constructor(){super(),this.tickets=[],this.couloirs=null,this.statuts=z}_couloirOuvert(e){let t=this.ctx.panneaux;return t?.ouvert(Ic(t.vue,e.cle))??!0}_nomCouloir(e,t){let n=this.ctx.panneaux;if(!n)return t;let r=Ic(n.vue,e.cle),i=n.ouvert(r),a=w.panneaux;return g`<button
      type="button"
      class="replier"
      data-replier=${r}
      aria-expanded=${i?`true`:`false`}
      aria-label=${e.titre}
      title=${i?a.reduireCouloir(e.titre):a.ouvrirCouloir(e.titre)}
      @click=${()=>n.basculer(r)}
    >
      ${t} ${Wc}
    </button>`}_compte(e){return g`<span role="cell" class="compte-couloir"
      ><span aria-hidden="true">${e||`–`}</span
      ><span class="visuellement-cache">${w.panneaux.tickets(e)}</span></span
    >`}_teteCouloir(e){if(e.type===`membre`&&e.membre){let t=e.membre?qi(this.ctx.etat,e.membre.id):null;return g`<div class="tete-couloir" role="rowheader">
        ${this._nomCouloir(e,g`<span class="nom"><kf-avatar .membre=${e.membre} .taille=${32}></kf-avatar>${e.titre}</span>`)}
        ${t?g`<span class="badge-en-cours ${t.atteint?`atteint`:``}"
              >${w.personne.enCours(t.n,t.limite)}</span
            >`:y}
      </div>`}return e.type===`groupe`?g`<div class="tete-couloir" role="rowheader">
        ${this._nomCouloir(e,g`<span class="nom"
            ><kf-avatar .pointille=${!0} .texte=${Yn(e.groupe?.nom??`?`)} .taille=${32}></kf-avatar
            >${e.titre}</span
          >`)}
      </div>`:e.type===`projet`&&e.projet?g`<div class="tete-couloir" role="rowheader">
        ${this._nomCouloir(e,g`<span class="nom"
            ><span class="pastille grande" style=${A({background:j(e.projet.couleur)})}></span
            >${e.titre}</span
          >`)}
        ${e.archive?g`<span class="mention">${w.carte.archive}</span>`:y}
      </div>`:g`<div class="tete-couloir" role="rowheader">
      ${this._nomCouloir(e,g`<span class="nom">${e.titre}</span>`)}
    </div>`}_colonnes(){let e=Vi(this.tickets),t=e=>this.ctx.panneaux?.ouvert(`colonne:${e}`)===!1;return g`<div class="defile-horizontal" data-defile>
      <div class="grille" style=${A({gridTemplateColumns:this.statuts.some(t)?this.statuts.map(e=>t(e)?`52px`:`minmax(180px, 1fr)`).join(` `):`repeat(${this.statuts.length}, minmax(180px, 1fr))`})}>
        ${this.statuts.map(n=>g`<kf-colonne
            .ctx=${this.ctx}
            .statut=${n}
            .tickets=${e[n]}
            .zone=${`:${n}`}
            .couloir=${``}
            .indication=${Mu(this.ctx,n)}
            .reduite=${t(n)}
          ></kf-colonne>`)}
      </div>
    </div>`}render(){if(!this.couloirs)return this._colonnes();let e=Vi([...new Map(this.couloirs.flatMap(e=>e.tickets.map(e=>[e.id,e]))).values()]),t=this.ctx.acteur;return g`<div class="defile-horizontal" data-defile>
      <div
        class="couloirs"
        role="table"
        aria-label=${w.filtres.couloirs}
        style=${A({gridTemplateColumns:`130px repeat(${this.statuts.length}, minmax(150px, 1fr))`})}
      >
        <div class="tete-colonnes" role="row">
          <span role="columnheader"></span>
          ${this.statuts.map(t=>g`<span role="columnheader"
              ><span class="pastille grande" style=${A({background:Gn[t]})}></span
              >${w.colonnes[t]}<span class="nombre">${e[t].length}</span>${ju(this.ctx,t)}</span
            >`)}
        </div>
        ${X(this.couloirs,e=>e.cle,e=>{let n=Vi(e.tickets),r=e.type===`membre`?e.membre?.id??null:null,i=this._couloirOuvert(e);return g`<div class="couloir" role="row" aria-label=${e.titre}>
              ${this._teteCouloir(e)}
              ${this.statuts.map(a=>i?g`<kf-colonne
                      role="cell"
                      .ctx=${this.ctx}
                      .statut=${a}
                      .tickets=${n[a]}
                      .zone=${`${e.cle}:${a}`}
                      .couloir=${e.cle}
                      .cellule=${!0}
                      .membreCouloir=${r}
                      .perso=${r!==null&&r===t.membreId}
                    ></kf-colonne>`:this._compte(n[a].length))}
            </div>`})}
      </div>
    </div>`}});function Nu(e,t,n=null){let{etat:r,acteur:i}=e,a=ta(r),o=a.map(e=>e.id),s=Ai(t,i),c=t.groupe===null?t.membres:null,l=n??(e.filtrable?t.projets:null),u=t=>e.action({type:`vue`,vue:t});return g`<div class="filtres" role="group" aria-label=${w.filtres.afficher}>
    <span class="etiquette-filtre">${w.filtres.afficher}</span>
    <div class="groupe-puces">
      ${i.membreId?g`<button
            type="button"
            class="puce"
            aria-pressed=${s?`true`:`false`}
            @click=${()=>u(e.filtrable?{...t,groupe:null,membres:[i.membreId]}:Oi(i.membreId))}
          >
            ${w.vues.mesTaches}
          </button>`:y}
      ${ra(r).map(n=>g`<button
          type="button"
          class="puce"
          aria-pressed=${t.groupe===n.id?`true`:`false`}
          @click=${()=>u(e.filtrable?{...t,groupe:n.id,membres:null}:ki(n.id))}
        >
          ${n.nom}
        </button>`)}
      <span class="separateur"></span>
      ${a.map(e=>g`<button
          type="button"
          class="puce"
          aria-pressed=${!s&&c?.includes(e.id)?`true`:`false`}
          @click=${()=>{let n=bu(s?[]:c??[],e.id,o);u({...t,groupe:null,membres:n??o})}}
        >
          <kf-avatar .membre=${e} .taille=${28}></kf-avatar>${e.prenom}
        </button>`)}
    </div>
    <span class="compteur"
      >${l?w.filtres.projetsDeLaCarte(l.map(e=>r.projets.get(e)?.nom??e)):w.filtres.tousLesProjets}</span
    >
  </div>`}D(`kf-vue-personne`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},aPrendre:{attribute:!1},tickets:{attribute:!1},statuts:{attribute:!1},projetsProposes:{attribute:!1},avecAValider:{attribute:!1},aPrendreFiltres:{attribute:!1},n:{type:Number},total:{type:Number}};constructor(){super(),this.visibles=[],this.aPrendre=null,this.tickets=[],this.statuts=z,this.projetsProposes=null,this.avecAValider=!0,this.aPrendreFiltres=null,this.n=0,this.total=0}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r}=e,i=Ai(t,r),a=Fi(t,n)??[...n.membres.keys()],o=Wi(this.tickets,n,{membres:a,garderVides:!0,complets:!1}),s=this.visibles.filter(e=>e.statut===`idee`),c=(this.aPrendreFiltres??this.aPrendre??this.visibles).filter(e=>this.statuts.includes(e.statut));return g`${Nu(e,t,this.projetsProposes)}
      ${i&&r.membreId?g`<div class="titre-mes-taches">
            <h2>${w.vues.mesTaches}</h2>
            <span class="mention">${Yi(this.aPrendre??this.visibles,r.membreId,this.statuts)}</span>
          </div>`:y}
      ${i&&r.profil===`parent`&&this.avecAValider&&!e.modeEnfants?g`<kf-a-verifier .ctx=${e}></kf-a-verifier>`:y}
      ${i&&r.profil===`parent`&&this.avecAValider?g`<kf-a-valider .ctx=${e} .idees=${s}></kf-a-valider>`:y}
      ${Ki(n,t,c).map(t=>g`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`)}
      ${e.filtrable?g`<div class="filtres rang-filtrer">
            <kf-filtres .ctx=${e} .vue=${t} .n=${this.n} .total=${this.total}></kf-filtres>
          </div>`:y}
      <kf-tableau .ctx=${e} .tickets=${this.tickets} .couloirs=${o} .statuts=${this.statuts}></kf-tableau>`}});var Pu=g`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M4 3l9 5-9 5z" fill="currentColor"></path>
</svg>`,Fu=g`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 8.5l3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;function Iu(e){return e?z.filter(e=>e!==`idee`):[...z]}D(`kf-mobile`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},aPrendre:{attribute:!1},tickets:{attribute:!1},onglet:{type:String},statuts:{attribute:!1},projetsProposes:{attribute:!1},avecAValider:{attribute:!1},aPrendreFiltres:{attribute:!1},complets:{attribute:!1},n:{type:Number},total:{type:Number}};constructor(){super(),this.visibles=[],this.aPrendre=null,this.tickets=[],this.onglet=`en_cours`,this.statuts=z,this.projetsProposes=null,this.avecAValider=!0,this.aPrendreFiltres=null,this.complets=null,this.n=0,this.total=0}_boutonRapide(e){let{acteur:t,etat:n,actif:r,enEnvoi:i}=this.ctx;if(!t.membreId||!e.assignes.includes(t.membreId))return y;let a=!r||i.has(e.id);return e.statut===`a_faire`&&ui(t,e,`en_cours`)&&!pi(t,e,`en_cours`,n)?g`<button
        type="button"
        class="bouton-rapide go"
        aria-label=${`${w.actions.goLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`en_cours`})}
      >
        ${Pu}${w.actions.go}
      </button>`:e.statut===`en_cours`&&ui(t,e,`fait`)?g`<button
        type="button"
        class="bouton-rapide fini"
        aria-label=${`${w.actions.finiLong} : ${e.titre}`}
        ?disabled=${a}
        @click=${()=>this.ctx.action({type:`deplacer`,ticketId:e.id,statut:`fait`})}
      >
        ${Fu}${w.actions.fini}
      </button>`:y}_flottant(e){let{ctx:t}=this;if(t.sansCreation)return y;let n=Si(t.acteur,t.etat,z);if(!n.length)return y;let r=n.includes(e)?e:n[0],i=t.acteur.profil===`parent`?w.creation.nouveauTicket:w.creation.jaiUneIdee;return t.modeles&&t.acteur.profil===`parent`?g`<div class="boutons-bas">
        <button
          type="button"
          class="bouton-modeles"
          aria-expanded=${t.menuModeles?`true`:`false`}
          aria-haspopup="dialog"
          data-modeles
          @click=${()=>t.action({type:`modeles`})}
        >
          ${Ga}${w.modeles.bouton}
        </button>
        <button
          type="button"
          class="bouton-nouveau"
          data-creer=${r}
          ?disabled=${!t.actif}
          @click=${()=>t.action({type:`creer`,statut:r})}
        >
          ${Ka}${i}
        </button>
      </div>`:g`<button
      type="button"
      class="bouton-flottant"
      data-creer=${r}
      aria-label=${i}
      ?disabled=${!t.actif}
      @click=${()=>t.action({type:`creer`,statut:r})}
    >
      +
    </button>`}_vide(e){return this.complets?.some(t=>t.statut===e)?g`<div class="vide">
      ${w.filtrer.videColonne}
      <button
        type="button"
        class="lien-filtres"
        @click=${()=>{let e=rc(this.vue);e&&this.ctx.action(e),pu(this)?.focus()}}
      >
        ${w.filtrer.toutEffacer}
      </button>
    </div>`:g`<div class="vide">${w.mobile.vide}</div>`}render(){let{ctx:e,vue:t}=this,{etat:n,acteur:r,glisse:i}=e,a=Ai(t,r),o=Iu(a).filter(e=>this.statuts.includes(e)),s=o.length?o:[...this.statuts],c=s.includes(this.onglet)?this.onglet:s[0],l=Vi(this.tickets),u=l[c],d=`mobile:${c}`,f=null,p=!1;if(i?.cible?.zoneId===d){let e=u.filter(e=>e.id!==i.ticketId);i.cible.index>=e.length?p=!0:f=e[i.cible.index].id}let m=this.visibles.filter(e=>e.statut===`idee`),ee=t.projets?.[0]??null,te=a&&r.membreId?g`<div class="titre-mes-taches">
            <h2>${w.vues.mesTaches}</h2>
            <span class="mention">${Yi(this.aPrendre??this.visibles,r.membreId,this.statuts)}</span>
          </div>`:y;return g`${t.type===`personne`&&!a?Nu(e,t,this.projetsProposes):y}
      ${t.type===`projet`?g`<div class="onglets-projets" role="tablist" aria-label=${w.projet.onglets}>
            ${ea(n).filter(e=>!this.projetsProposes||this.projetsProposes.includes(e.id)).map(n=>g`<button
                type="button"
                role="tab"
                aria-selected=${n.id===ee?`true`:`false`}
                @click=${()=>e.action({type:`vue`,vue:{...t,projets:[n.id]}})}
              >
                <span class="pastille" style=${A({background:j(n.couleur)})}></span>${n.nom}
                <span class="nombre-ouverts">${Qi(this.visibles,n.id)}</span>
              </button>`)}
          </div>`:y}
      ${a&&r.profil===`parent`&&this.avecAValider&&!e.modeEnfants?g`<kf-a-verifier .ctx=${e}></kf-a-verifier>`:y}
      ${a&&r.profil===`parent`&&this.avecAValider?g`<kf-a-valider .ctx=${e} .idees=${m}></kf-a-valider>`:y}
      ${t.type===`personne`?Ki(n,t,(this.aPrendreFiltres??this.aPrendre??this.visibles).filter(e=>this.statuts.includes(e.statut))).map(t=>g`<kf-a-prendre .ctx=${e} .groupe=${t.groupe} .tickets=${t.tickets}></kf-a-prendre>`):y}
      ${e.filtrable?g`<div class="rang-filtrer-mobile ${a?`avec-titre`:``}">
            ${te}<kf-filtres .ctx=${e} .vue=${t} .n=${this.n} .total=${this.total}></kf-filtres>
          </div>`:te}
      <div class="onglets-colonnes" role="tablist" aria-label=${w.mobile.colonnes}>
        ${s.map(t=>{let n=`onglet:${t}`;return g`<button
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
              ><span class="pastille" style=${A({background:Gn[t]})}></span>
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
        ${X(u,e=>e.id,t=>g`${f===t.id?g`<div class="emplacement" aria-hidden="true"></div>`:y}
            <div class="ligne-mobile">
              <kf-carte .ctx=${e} .ticket=${t} .perso=${!0}></kf-carte>
              ${this._boutonRapide(t)}
            </div>`)}
        ${p?g`<div class="emplacement" aria-hidden="true"></div>`:y}
        ${u.length===0?this._vide(c):y}
      </div>
      ${this._flottant(c)}`}}),D(`kf-qui-es-tu`,class extends k{static properties={etat:{attribute:!1},enfants:{type:Boolean},compact:{type:Boolean},etroit:{type:Boolean},choisi:{attribute:!1},minutesRetour:{type:Number},tickets:{attribute:!1}};surChoisir=()=>void 0;constructor(){super(),this.enfants=!1,this.compact=!1,this.etroit=!1,this.choisi=null,this.minutesRetour=2,this.tickets=null}_compact(){let e=[...this.etat.membres.values()].filter(e=>e.role===`enfant`&&!e.archive),t=this.choisi?this.etat.membres.get(this.choisi):void 0;return g`<section class="qui-compact" aria-labelledby="kf-titre-qui-compact">
      <h2 id="kf-titre-qui-compact">${w.ecran.quiEsTu}</h2>
      <div class="rangee-qui" role="radiogroup" aria-labelledby="kf-titre-qui-compact">
        ${e.map(e=>g`<button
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
        ${t&&!this.etroit?g`<span class="aide-qui">${w.enfants.quiEsTuAide(t.prenom,this.minutesRetour)}</span>`:y}
      </div>
    </section>`}render(){if(this.compact)return this._compact();let e=[...this.etat.membres.values()].filter(e=>e.role===`enfant`&&!e.archive);if(e.length===0)return g`<div class="bandeau alerte" role="status">${w.ecran.aucunEnfant}</div>`;let t=this.enfants?this.etroit?140:200:128;return g`<section class="qui-es-tu ${this.enfants?`habille`:``}" aria-labelledby="kf-titre-qui">
      <h1 id="kf-titre-qui">${w.ecran.quiEsTu}</h1>
      <div class="enfants">
        ${e.map(e=>g`<button type="button" class="bouton-enfant" data-membre=${e.id} @click=${()=>this.surChoisir(e.id)}>
            <kf-avatar .membre=${e} .taille=${t}></kf-avatar>
            <span class="prenom">${e.prenom}</span>
            <span class="taches">${w.ecran.taches(Xi(this.etat,e.id,this.tickets??void 0))}</span>
          </button>`)}
      </div>
      <span class="note-ecran">${w.ecran.note}</span>
    </section>`}}),D(`kf-vue-projet`,class extends k{static properties={ctx:{attribute:!1},vue:{attribute:!1},visibles:{attribute:!1},tickets:{attribute:!1},statuts:{attribute:!1},projetsProposes:{attribute:!1},complets:{attribute:!1},n:{type:Number},total:{type:Number}};constructor(){super(),this.visibles=[],this.tickets=[],this.statuts=z,this.projetsProposes=null,this.complets=null,this.n=0,this.total=0}_changer(e){this.ctx.action({type:`vue`,vue:{...this.vue,...e}})}render(){let{etat:e}=this.ctx,t=ea(e).filter(e=>!this.projetsProposes||this.projetsProposes.includes(e.id)),n=this.vue.projets?.[0]??null,r=n?e.projets.get(n):void 0;if(!r)return g`<p class="message-central">${w.projet.aucun}</p>`;let i=Zi(this.complets??this.tickets),a=i.total?Math.round(i.faits/i.total*100):0,o=j(r.couleur),s=this.vue.regroupement===`personne`?Wi(this.tickets,e,{membres:ec(this.vue,e),garderVides:!1,complets:!0}):null;return g`<div class="onglets-projets" role="tablist" aria-label=${w.projet.onglets}>
        ${t.map(e=>g`<button
            type="button"
            role="tab"
            aria-selected=${e.id===n?`true`:`false`}
            @click=${()=>this._changer({projets:[e.id]})}
          >
            <span class="pastille" style=${A({background:j(e.couleur)})}></span>${e.nom}
            <span class="nombre-ouverts">${Qi(this.visibles,e.id)}</span>
          </button>`)}
      </div>
      <div class="entete-projet">
        <span class="icone-projet" style=${A({background:o})}
          ><kf-icone .icone=${r.icone} .repli=${[...r.nom][0]??``}></kf-icone
        ></span>
        <div>
          <h2>${r.nom}${r.archive?g` <span class="mention">${w.carte.archive}</span>`:y}</h2>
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
            ><span style=${A({width:`${a}%`})}></span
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
      ${this.ctx.filtrable?g`<div class="filtres rang-filtrer">
            <kf-filtres .ctx=${this.ctx} .vue=${this.vue} .n=${this.n} .total=${this.total}></kf-filtres>
          </div>`:y}
      <kf-tableau
        .ctx=${this.ctx}
        .tickets=${this.tickets}
        .couloirs=${s}
        .statuts=${this.statuts}
      ></kf-tableau>`}});function Lu(e,t){return!e.echeance||e.statut===`fait`||e.statut===`idee`?null:Ut(e,t)?{texte:w.enfants.reperes.enRetard,retard:!0}:e.echeance.date===zt(t)&&(e.echeance.heure??``)>=`17:00`?{texte:w.enfants.reperes.ceSoir,retard:!1}:{texte:Qt(e.echeance.date,t),retard:!1}}D(`kf-carte-enfant`,class extends k{static properties={ctx:{attribute:!1},ticket:{attribute:!1},membreCouloir:{attribute:!1},prendre:{type:Boolean},ligne:{type:Boolean},preneurUnique:{attribute:!1}};constructor(){super(),this.membreCouloir=null,this.prendre=!1,this.ligne=!1,this.preneurUnique=null}_ouvrir(e){e.target.closest(`button`)||this.ctx.action({type:`apercu`,ticketId:this.ticket.id})}_touche(e){e.target===e.currentTarget&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),this.ctx.action({type:`apercu`,ticketId:this.ticket.id}))}_picto(e){let t=this.ticket,n=this.ctx.etat.projets.get(t.projet),r=`color-mix(in srgb, ${j(n?.couleur)} 18%, var(--kf-surface))`,i=M(t.picto),a=i===`emoji`?t.picto:i===`mdi`&&t.picto?g`<kf-icone .icone=${t.picto} .repli=${`•`}></kf-icone>`:n?g`<kf-icone .icone=${n.icone} .repli=${`•`}></kf-icone>`:`•`;return g`<span class="picto-enfant-cadre">
      <span class="picto-enfant" aria-hidden="true" style=${A({background:r})}>${a}</span>
      ${this._attend()?g`<span
            class="coin-etoile attente"
            role="img"
            aria-label=${w.enfants.verification.etoileAttente}
            title=${w.enfants.verification.etoileAttente}
            >${Ea(22)}</span
          >`:e===`etoile`&&t.statut!==`idee`?g`<span class="coin-etoile" role="img" aria-label=${w.enfants.reperes.etoile} title=${w.enfants.reperes.etoile}
              >${H(this.prendre?28:22)}</span
            >`:y}
    </span>`}_attend(){return Ds(this.ticket,this.membreCouloir)}_boiteAttente(){return this._attend()?g`<span class="boite-attente">${W(26)}${w.enfants.verification.papaMaman}</span>`:y}_badgeARefaire(){return Cs(this.ticket)?g`<span class="puce-enfant a-refaire">${ka(14)}${w.enfants.verification.aRefaire}</span>`:y}_motParent(){return Tu(Os(this.ticket,this.ctx.etat),34,w.enfants.verification)}_reperes(e){let t=this.ticket,n=w.enfants.reperes,{etat:r,maintenant:i}=this.ctx,a=Lu(t,i),o=this.membreCouloir===null?[]:t.assignes.filter(e=>e!==this.membreCouloir).map(e=>r.membres.get(e)?.prenom).filter(e=>!!e),s=[this._badgeARefaire(),t.recurrence_id?g`<span class="puce-enfant recurrente" role="img" aria-label=${n.recurrente} title=${n.recurrente}
            >${Pa()}</span
          >`:y,a?g`<span class="puce-enfant ${a.retard?`retard`:``}">${Na()}${a.texte}</span>`:y,this.prendre&&e===`etoile`?g`<span class="puce-enfant plus-etoile">${H(16)}${n.plusUneEtoile}</span>`:y,e===`epingle`&&t.statut!==`idee`&&t.statut!==`fait`?g`<span class="puce-enfant epingle">${Ma()}${n.epingle}</span>`:y,t.envie?g`<span class="puce-enfant prix-envie" role="img" aria-label=${n.prixEnvieLong(t.envie.prix)}
            >${n.prixEnvie(t.envie.prix)}</span
          >`:y,t.envie?.etat===`reservee`&&t.statut===`idee`?g`<span class="puce-enfant demandee">${W()}${n.demandee}</span>`:y,o.length?g`<span class="puce-enfant">${n.avec(o.join(`, `))}</span>`:y].filter(e=>e!==y);return s.length?g`<span class="reperes-enfant">${s}</span>`:y}_bouton(){return g`${this._action()}${this._pasMoi()}`}_action(){let{acteur:e,etat:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket,a=this.membreCouloir;if(a===null)return y;let o=ba(e,i,t,a),s=w.enfants.actions,c=!n||r.has(i.id);return o?o.bloquee?g`<button type="button" class="action-enfant bloquee" aria-disabled="true" data-action=${o.type}>
            ${Fa()}${s.bloquee}
          </button>`:g`<button
            type="button"
            class="action-enfant ${o.type}"
            data-action=${o.type}
            ?disabled=${c}
            @click=${()=>this.ctx.action({type:`deplacer`,ticketId:i.id,statut:o.statut,...o.type===`finir`?{felicitation:a}:{}})}
          >
            ${o.type===`finir`?Oa():Da()}${s[o.type]}
          </button>`:y}_pasMoi(){let{acteur:e,actif:t,enEnvoi:n}=this.ctx,r=this.ticket,i=this.membreCouloir;if(i===null)return y;let a=w.enfants.actions,o=!t||n.has(r.id);return xa(e,r,i)?g`<button
          type="button"
          class="pas-moi"
          aria-label=${a.pasMoiLong}
          ?disabled=${o}
          @click=${()=>this.ctx.action({type:`rendre`,ticketId:r.id})}
        >
          ${ka()}${a.pasMoi}
        </button>`:y}_preneurs(){let{acteur:e,etat:t,actif:n,enEnvoi:r}=this.ctx,i=this.ticket,a=va(e,i,t),o=this.preneurUnique,s=o===null?a:a.filter(e=>e.id===o);if(!s.length)return y;let c=w.enfants.prendre,l=e.profil===`parent`;return o===null?g`<span class="preneurs">
      <span class="c-est-moi">${c.cestMoi}</span>
      ${s.map(a=>{let o=ya(e,i,t,a.id);return g`<button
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
    </span>`:this._cestMoi(s[0])}_cestMoi(e){let{acteur:t,etat:n,actif:r,enEnvoi:i}=this.ctx,a=this.ticket,o=ya(t,a,n,e.id);return g`<button
      type="button"
      class="preneur unique ${o?`bloque`:``}"
      data-membre=${e.id}
      aria-disabled=${o?`true`:`false`}
      style=${A({borderColor:j(e.couleur)})}
      ?disabled=${!r||i.has(a.id)}
      @click=${()=>this.ctx.action({type:`prendre-pour`,ticketId:a.id,membreId:e.id})}
    >
      <kf-avatar .membre=${e} .taille=${40}></kf-avatar>${w.unEnfant.cestMoi}
    </button>`}_reperesLigne(e){let t=this.ticket,n=w.enfants.reperes,r=w.unEnfant.etats[t.statut],i=Lu(t,this.ctx.maintenant),a=t.assignes.filter(e=>e!==this.membreCouloir).map(e=>this.ctx.etat.membres.get(e)?.prenom).filter(e=>!!e);return g`<span class="reperes-enfant">
      ${this._badgeARefaire()}
      ${r?g`<span class="puce-enfant etat-ligne ${t.statut} ${i?.retard?`retard`:``}"
            >${t.statut===`en_cours`?Da():t.statut===`en_attente`?W():Na()}${i?`${r} · ${i.texte}`:r}</span
          >`:y}
      ${e===`epingle`?g`<span class="puce-enfant epingle">${Ma()}${n.epingle}</span>`:y}
      ${t.recurrence_id?g`<span class="puce-enfant recurrente" role="img" aria-label=${n.recurrente} title=${n.recurrente}
            >${Pa()}</span
          >`:y}
      ${a.length?g`<span class="puce-enfant">${n.avec(a.join(`, `))}</span>`:y}
    </span>`}render(){let e=this.ticket,t=Su(e,this.ctx.etat),n=[`carte-enfant`,e.statut===`idee`?`idee`:``,e.statut===`fait`?`faite`:``,this.prendre?`a-prendre`:``,this.ligne?`ligne-enfant`:``,this.ctx.enEnvoi.has(e.id)?`envoi`:``,this._attend()?`en-attente-verif`:``,Cs(e)?`a-refaire`:``].filter(Boolean).join(` `);return this.ligne?g`<article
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
          ${this._reperesLigne(t)} ${this._motParent()}
        </span>
        ${this._pasMoi()}${this._action()}
      </article>`:g`<article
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
      ${this._motParent()} ${this._boiteAttente()}
      ${this.prendre?this._preneurs():this._bouton()}
    </article>`}});var Ru=4e3;D(`kf-felicitation`,class extends k{static properties={felicitation:{attribute:!1}};constructor(){super(),this.felicitation=null}render(){let e=this.felicitation,t=e!==null&&!zl();return g`<span class="zone-felicitation" role="status" aria-live="polite"
      >${e?g`<span class="felicitation ${t?`animee`:``} ${e.attente?`attente`:``}" data-numero=${e.numero}
            >${e.attente?w.enfants.felicitation.attente:e.etoile?w.enfants.felicitation.etoile:w.enfants.felicitation.sansEtoile}${t?g`<span class="etincelles" aria-hidden="true"
                  ><span>${H(18)}</span><span>${H(14)}</span><span>${H(18)}</span></span
                >`:y}</span
          >`:y}</span
    >`}}),D(`kf-tirelire`,class extends k{static properties={ctx:{attribute:!1},membre:{attribute:!1}};constructor(){super(),this.membre=null}render(){let e=w.enfants.etoiles,{etat:t,acteur:n,maintenant:r}=this.ctx,i=this.membre,a=i?tl(n,t,i.id):null;if(!i||!a)return y;let o=El(t,i.id),s=Y(a),c=Yc(a),l=Zc(a,o),u=wi(n,t.reglages),d=$c(a,r)?.fini===!0;return g`<section class="tirelire" aria-label=${e.tirelireRegion} data-membre=${i.id}>
      <span class="cadre-cochon">${La(54)}</span>
      <span class="tirelire-chiffres">
        <span class="tirelire-de">${e.tirelire(i.prenom)}</span>
        <span class="tirelire-total"
          >${s}<span role="img" aria-label=${e.etoiles}>${H(40)}</span>${wu(Es(t.tickets.values(),i.id),24)}</span
        >
        <span class="tirelire-semaine">${e.semaine(Xc(a,r))}</span>
        ${c?g`<span class="tirelire-reserve">${e.misesDeCote(c)}</span>`:y}
      </span>
      ${u?g`<span class="tirelire-envie">
            <button
              type="button"
              class="bouton-envie ${d?`fini`:l?`manque`:``}"
              aria-label=${d?w.enfants.limite.proposer:e.proposerLabel(o,l)}
              @click=${()=>this.ctx.action({type:`envies`,membreId:i.id})}
            >
              <span class="libelle-envie">${Ia()}${e.proposer}</span>
              ${d?g`<span class="lune-envie">${Va(30)}</span>`:g`<span class="rangee-etoiles" aria-hidden="true">${Qc(a,o).map(e=>H(22,e))}</span>`}
            </button>
            <span class="gratuit">${e.gratuit}</span>
          </span>`:y}
    </section>`}}),D(`kf-vue-enfants`,class extends k{static properties={ctx:{attribute:!1},tickets:{attribute:!1},enfants:{attribute:!1},choisi:{attribute:!1},ecranPartage:{type:Boolean},felicitations:{attribute:!1},statuts:{attribute:!1},minutesRetour:{type:Number},_pauseDepliee:{state:!0},_couloirEtroit:{state:!0}};constructor(){super(),this.tickets=[],this.enfants=[],this.choisi=null,this.ecranPartage=!1,this.felicitations=/* @__PURE__ */ new Map,this.statuts=z,this.minutesRetour=2,this._pauseDepliee=!1,this._couloirEtroit=null}willUpdate(e){e.has(`choisi`)&&e.get(`choisi`)!==void 0&&(this._pauseDepliee=!1)}_haut(){let{ctx:e}=this,t=this.choisi?e.etat.membres.get(this.choisi)??null:null,n=this.ecranPartage?g`<kf-qui-es-tu
          .etat=${e.etat}
          .compact=${!0}
          .etroit=${e.etroit}
          .choisi=${this.choisi}
          .minutesRetour=${this.minutesRetour}
          .surChoisir=${t=>e.action({type:`choisir-enfant`,membreId:t})}
        ></kf-qui-es-tu>`:y,r=t&&e.etat.reglages.etoiles_actives!==!1?g`<kf-tirelire .ctx=${e} .membre=${t}></kf-tirelire>`:y;return n===y&&r===y?y:g`<div class="haut-enfants">${n}${r}</div>`}_aPrendre(){let e=w.enfants.prendre,t=_a(this.ctx.etat,this.tickets).filter(e=>this.statuts.includes(e.statut));return g`<section class="a-prendre-enfants" aria-labelledby="kf-titre-a-prendre-enfants">
      <div class="tete-a-prendre">
        <h2 id="kf-titre-a-prendre-enfants">${e.titre}</h2>
        <span class="aide-a-prendre">${e.aide}</span>
      </div>
      ${t.length===0?g`<span class="tout-est-pris">${e.vide}</span>`:g`<div class="grille-a-prendre">
            ${X(t,e=>e.id,e=>g`<kf-carte-enfant .ctx=${this.ctx} .ticket=${e} .prendre=${!0}></kf-carte-enfant>`)}
          </div>`}
    </section>`}_teteCouloir(e){let{ctx:t}=this,n=j(e.couleur),r=qi(t.etat,e.id),i=tl(t.acteur,t.etat,e.id),a=w.enfants;return g`<div class="tete-couloir-enfant" role="rowheader">
      <span class="qui-couloir">
        <kf-avatar .membre=${e} .taille=${t.etroit?56:76}></kf-avatar>
        <span class="prenom-couloir">${e.prenom}</span>
      </span>
      ${r?g`<span class="jauge ${r.atteint?`pleine`:``}" role="img" aria-label=${a.jauge(r.n,r.limite)}>
            ${Array.from({length:r.limite},(e,t)=>g`<span
                  class="case-jauge"
                  style=${A({borderColor:n,background:t<r.n?n:`var(--kf-surface)`})}
                ></span>`)}<span class="jauge-texte">${a.jaugeCourte(r.n,r.limite)}</span>
          </span>`:y}
      ${i?g`<button
            type="button"
            class="pastille-etoiles"
            data-membre=${e.id}
            aria-label=${a.etoiles.pastille(Y(i))}
            @click=${()=>t.action({type:`mes-etoiles`,membreId:e.id})}
          >
            ${H(26)}${Y(i)}
          </button>`:y}
      ${i?wu(Es(t.etat.tickets.values(),e.id),20):y}
      <kf-felicitation .felicitation=${this.felicitations.get(e.id)??null}></kf-felicitation>
    </div>`}_cellule(e,t,n,r,i=!0){return r?g`<div class="cellule-enfant repliee" role="cell"></div>`:g`<div class="cellule-enfant" role=${i?`cell`:y} data-statut=${t}>
      ${X(n,e=>e.id,t=>g`<kf-carte-enfant .ctx=${this.ctx} .ticket=${t} .membreCouloir=${e.id}></kf-carte-enfant>`)}
    </div>`}_enteteColonne(e,t,n,r=!1){let i=w.enfants.colonnes[e],a=g`<span class="icone-colonne" style=${A({background:Gn[e]})}
      >${Ta(e)}</span
    >`;return n?g`<span role="columnheader" class="colonne-enfant repliee">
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
      </span>`:r?g`<span role="columnheader" class="colonne-enfant" data-statut=${e}>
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
      </span>`:g`<span role="columnheader" class="colonne-enfant" data-statut=${e}>${a}${i}</span>`}_grille(){let e=pa(this.enfants,this.choisi).map(e=>({m:e,tickets:ma(this.tickets,e.id)})),t=e.flatMap(e=>e.tickets),n=Sa(t),r=n&&!this._pauseDepliee,i=t.filter(e=>e.statut===`en_attente`).length,a={gridTemplateColumns:`170px ${this.statuts.map(e=>e===`en_attente`&&r?`56px`:`minmax(0, 1fr)`).join(` `)}`};return g`<div class="defile-horizontal" data-defile>
      <div class="tableau-enfants" role="table" aria-label=${w.enfants.titre}>
        <div class="ligne-colonnes-enfants" role="row" style=${A(a)}>
          <span role="columnheader"></span>
          ${this.statuts.map(e=>this._enteteColonne(e,e===`en_attente`?i:0,e===`en_attente`&&r,e===`en_attente`&&n&&this._pauseDepliee))}
        </div>
        ${X(e,e=>e.m.id,({m:e,tickets:t})=>{let n=Vi(t),i=j(e.couleur),o=e.id===this.choisi;return g`<div
              class="couloir-enfant ${o?`choisi`:``}"
              role="row"
              aria-label=${e.prenom}
              data-membre=${e.id}
              style=${A({...a,background:`color-mix(in srgb, ${i} 10%, var(--kf-surface))`,borderColor:o?i:`transparent`})}
            >
              ${this._teteCouloir(e)}
              ${this.statuts.map(t=>this._cellule(e,t,n[t],t===`en_attente`&&r))}
            </div>`})}
      </div>
    </div>`}_etroit(){let{ctx:e}=this,t=e.acteur.profil===`parent`,n=(t?this._couloirEtroit:this.choisi)??this.enfants.find(e=>e.id===this.choisi)?.id??this.enfants[0]?.id??null,r=this.enfants.find(e=>e.id===n)??this.enfants[0],i=t&&this.enfants.length>1?g`<div class="rangee-qui" role="radiogroup" aria-label=${w.enfants.titre}>
            ${this.enfants.map(e=>g`<button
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
          </div>`:y;if(!r)return g`${this._haut()}${this._aPrendre()}`;let a=Vi(ma(this.tickets,r.id)),o=j(r.couleur);return g`${this._haut()}${i}${this._aPrendre()}
      <section
        class="couloir-enfant etroit choisi"
        aria-label=${r.prenom}
        data-membre=${r.id}
        style=${A({background:`color-mix(in srgb, ${o} 10%, var(--kf-surface))`,borderColor:o})}
      >
        ${this._teteCouloir(r)}
        ${this.statuts.filter(e=>e!==`en_attente`||a[e].length>0).map(e=>g`<div class="colonne-etroite" data-statut=${e}>
            <h3 class="colonne-enfant">
              <span class="icone-colonne" style=${A({background:Gn[e]})}>${Ta(e)}</span
              >${w.enfants.colonnes[e]}<span class="nombre">${a[e].length}</span>
            </h3>
            ${this._cellule(r,e,a[e],!1,!1)}
          </div>`)}
      </section>`}render(){return this.ctx.etroit?this._etroit():g`${this._haut()}${this._aPrendre()}${this._grille()}`}});var zu=[{id:`jouer`,picto:`🎲`,projet:`quotidien`},{id:`sortir`,picto:`🌳`,projet:`quotidien`},{id:`manger`,picto:`🍰`,projet:`quotidien`},{id:`film`,picto:`🎬`,projet:`quotidien`},{id:`dessiner`,picto:`🖍️`,projet:`quotidien`},{id:`animal`,picto:`🐾`,projet:`quotidien`},{id:`maison`,picto:`🏠`,projet:`maison`},{id:`autre`,picto:`✨`,projet:`quotidien`}];function Bu(e){return w.donnees.idees[e.id]}function Vu(e,t=36){return g`<span class="jetons-envies" role="img" aria-label=${w.enfants.limite.jetons(e.reste,e.limite)}>
    ${Array.from({length:e.limite},(n,r)=>Ba(t,r<e.reste))}
  </span>`}function Hu(e){return g`<div class="annonce-fini" role="status">
    ${e?g`<span class="bandeau-fini"><span class="rond-lune">${Va(30)}</span>${w.enfants.limite.fini}</span>`:y}
  </div>`}D(`kf-idee-enfant`,class extends k{static properties={ctx:{attribute:!1},membre:{attribute:!1},envie:{type:Boolean},retourVers:{attribute:!1},_etape:{state:!0},_tuile:{state:!0},_texte:{state:!0},_envoi:{state:!0},_erreur:{state:!0},_manque:{state:!0}};envoyerIdee=()=>Promise.resolve();envoyerEnvie=()=>Promise.resolve();surFermer=()=>void 0;_focusRemplace=!1;constructor(){super(),this.envie=!1,this.retourVers=`tableau`,this._etape=1,this._tuile=null,this._texte=``,this._envoi=!1,this._erreur=null,this._manque=null}willUpdate(e){super.willUpdate(e);let t=this.getRootNode().activeElement??null;this._focusRemplace=this.contains(t)&&t?.closest(`.tuiles-idee, .envoyer-idee`)!=null}updated(e){super.updated(e),this._focusRemplace&&this.querySelector(`.bandeau-fini`)&&this.querySelector(`.fermer-idee`)?.focus()}_recommencer(){this._etape=1,this._tuile=null,this._texte=``,this._erreur=null,this._manque=null}_choisir(e){this._tuile=e,this._erreur=null,this._manque=null,this._etape=2}_champs(){let e=this._tuile;if(!e)return null;let t=this._texte.trim().slice(0,200)||Bu(e),n=nl(this.ctx.etat,this.envie?gl:e.projet);return{titre:t,picto:e.picto,projet:n}}async _envoyer(){let e=this._champs();if(e&&!this._envoi){this._envoi=!0,this._erreur=null,this._manque=null;try{this.envie?await this.envoyerEnvie(e):await this.envoyerIdee({...e,statut:`idee`,assignes:[this.membre.id]}),this._etape=3}catch(e){let t=Mt(e);t===null?this._erreur=()=>Ft(e,!1).texte:this._manque=t}finally{this._envoi=!1}}}_etapes(){let e=w.enfants.idee;return g`<span class="etapes-idee" role="img" aria-label=${e.etape(this._etape,e.etapes[this._etape-1])}>
      ${[1,2,3].map(e=>g`<span class="point-etape ${e<=this._etape?`fait`:``}"></span>`)}
    </span>`}_prix(){let{etat:e,acteur:t}=this.ctx,n=e.reglages.prix_envie,r=tl(t,e,this.membre.id);return{prix:n,manque:this._manque??Zc(r,n),rangee:Qc(r,n)}}_fini(){if(!this.envie||!this.ctx.etat.reglages.boite_a_idees)return null;let{etat:e,acteur:t,maintenant:n}=this.ctx,r=$c(tl(t,e,this.membre.id),n);return r&&r.fini&&!this._envoi}_rangeeManque(e,t){return g`<span class="manque-envie" role="img" aria-label=${w.enfants.idee.manque(e)}>
      ${t.map(e=>H(34,e))}
    </span>`}_etape1(){let e=w.enfants.idee,t=this._fini();return g`${t===null?y:Hu(t)}
      ${t?y:g`<h2 id="kf-titre-etape-idee">${this.envie?e.pourQuoiEnvie:e.pourQuoi}</h2>
            <div class="tuiles-idee" role="group" aria-labelledby="kf-titre-etape-idee">
              ${zu.map(e=>g`<button type="button" class="tuile-idee" data-picto=${e.picto} @click=${()=>this._choisir(e)}>
                  <span class="picto-tuile" aria-hidden="true">${e.picto}</span>
                  <span class="mot-tuile">${Bu(e)}</span>
                </button>`)}
            </div>`}`}_etape2(){let e=w.enfants.idee,t=this._tuile,n=this._champs(),r=this.envie?this._prix():null,i=j(this.membre.couleur),a=this._fini();return g`<h2 id="kf-titre-etape-idee">${e.raconter}</h2>
      <div class="raconter-idee">
        <label class="champ-idee">
          <span>${e.ecrire}</span>
          <input
            class="champ"
            name="titre-idee"
            maxlength=${200}
            .value=${N(this._texte)}
            @input=${e=>this._texte=e.target.value}
          />
        </label>
        <div class="apercu-idee" style=${A({borderColor:i})}>
          <span class="picto-tuile" aria-hidden="true">${t.picto}</span>
          <span class="titre-enfant">${n.titre}</span>
          <kf-avatar .membre=${this.membre} .taille=${44}></kf-avatar>
        </div>
        <span class="aide-idee">${e.pasOblige}</span>
        ${this._erreur&&!a?g`<div class="bandeau erreur" role="alert">${this._erreur()}</div>`:y}
        ${a===null?y:Hu(a)}
        ${a?y:r&&r.manque>0?this._rangeeManque(r.manque,r.rangee):g`<button type="button" class="envoyer-idee" ?disabled=${this._envoi||!this.ctx.actif} @click=${()=>void this._envoyer()}>
              ${this._envoi?e.envoi:e.envoyer}
            </button>`}
        <button type="button" class="bouton retour-idee" @click=${()=>this._recommencer()}>${e.retour}</button>
      </div>`}_etape3(){let e=w.enfants.idee;return g`<div class="idee-partie" role="status">
      <span class="picto-tuile" aria-hidden="true">${this._tuile?.picto??`✨`}</span>
      <h2>${this.envie?e.partieEnvie:e.partie}</h2>
      <p>
        ${this.envie?g`<span class="puce-enfant demandee">${W()}${w.enfants.reperes.demandee}</span>`:e.regarder}
      </p>
      <div class="boutons-idee">
        ${this.envie?y:g`<button type="button" class="bouton une-autre" @click=${()=>this._recommencer()}>${e.uneAutre}</button>`}
        <button type="button" class="bouton primaire" @click=${()=>this.surFermer()}>
          ${this.retourVers===`envies`?w.enfants.envies.retourListe:this.retourVers===`etoiles`?e.retourEtoiles:e.retourTableau}
        </button>
      </div>
    </div>`}render(){let e=w.enfants.idee,t=this.envie?this._prix():null;return g`<section class="idee-enfant" aria-labelledby="kf-titre-idee">
      <div class="tete-idee">
        <button type="button" class="bouton fermer-idee" @click=${()=>this.surFermer()}>✕ ${e.fermer}</button>
        <h1 id="kf-titre-idee">${this.envie?e.titreEnvie:e.titre}</h1>
        ${t?g`<span class="puce-enfant prix-envie">${H(16)}${e.prix(t.prix)}</span>`:y}
        <span class="espace"></span>
        ${this._etapes()}
      </div>
      ${this._etape===1?this._etape1():this._etape===2?this._etape2():this._etape3()}
    </section>`}});function Uu(e,t,n){let r=Math.max(1,n),i=e+t;return Math.min(40,Math.max(r,Math.ceil((i+1)/r)*r))}D(`kf-mes-etoiles`,class extends k{static properties={ctx:{attribute:!1},membre:{attribute:!1},enfants:{attribute:!1}};surRetour=()=>void 0;surChoisir=()=>void 0;constructor(){super(),this.enfants=[]}_grille(e,t,n){let r=w.enfants.mesEtoiles,i=Uu(e,t,n);return g`<span class="grille-etoiles" role="img" aria-label=${r.grille(e,t)}>
      ${Array.from({length:i},(n,r)=>g`<span class="case-etoile ${r<e?`pleine`:r<e+t?`reservee`:`libre`}"
          >${H(26,r<e+t)}</span
        >`)}
    </span>`}_choisirEnvie(e){let{etat:t,acteur:n,maintenant:r}=this.ctx,i=w.enfants.mesEtoiles,a=tl(n,t,this.membre.id),o=El(t,this.membre.id),s=Zc(a,o),c=e&&$c(a,r)?.fini===!0;return g`<button
      type="button"
      class="bouton-envie vers-liste ${c?`fini`:s?`manque`:``}"
      aria-label=${c?w.enfants.limite.choisir:i.choisirEnvieLabel(o,s)}
      @click=${()=>this.ctx.action({type:`envies`,membreId:this.membre.id})}
    >
      <span class="libelle-envie">${Ia()}${i.choisirEnvie}</span>
      ${c?g`<span class="lune-envie">${Va(30)}</span>`:g`<span class="rangee-etoiles" aria-hidden="true">${Qc(a,o).map(e=>H(22,e))}</span>`}
    </button>`}render(){let e=w.enfants.mesEtoiles,{etat:t,acteur:n,maintenant:r}=this.ctx,i=n.profil===`parent`,a=wi(n,t.reglages)&&n.membreId===this.membre.id,o=tl(n,t,this.membre.id),s=t.reglages.prix_envie,c=Y(o),l=Yc(o);return g`<section class="mes-etoiles" aria-labelledby="kf-titre-mes-etoiles">
      <div class="tete-idee">
        <button type="button" class="bouton" @click=${()=>this.surRetour()}>← ${e.retour}</button>
        <h1 id="kf-titre-mes-etoiles">${i?e.titreDe(this.membre.prenom):e.titre}</h1>
      </div>
      ${i&&this.enfants.length>1?g`<div class="rangee-qui" role="radiogroup" aria-label=${e.choisir}>
            ${this.enfants.map(e=>g`<button
                type="button"
                role="radio"
                class="enfant-compact"
                data-membre=${e.id}
                aria-checked=${e.id===this.membre.id?`true`:`false`}
                @click=${()=>this.surChoisir(e.id)}
              >
                <kf-avatar .membre=${e} .taille=${56}></kf-avatar><span class="prenom">${e.prenom}</span>
              </button>`)}
          </div>`:y}
      <div class="tirelire grande">
        <span class="cadre-cochon">${La(54)}</span>
        <span class="tirelire-chiffres">
          <span class="tirelire-de">${w.enfants.etoiles.tirelire(this.membre.prenom)}</span>
          <span class="tirelire-total">${c}<span role="img" aria-label=${w.enfants.etoiles.etoiles}>${H(40)}</span></span>
          <span class="tirelire-semaine">${e.semaine(Xc(o,r))}</span>
          ${l?g`<span class="tirelire-reserve">${e.reserve(l)}</span>`:y}
        </span>
        ${this._grille(c,l,s)}
      </div>
      <section class="comment-gagner" aria-labelledby="kf-titre-gagner">
        <h2 id="kf-titre-gagner">${e.commentGagner}</h2>
        <span class="regle-etoile">${H(22)}${e.regleCoup}</span>
        <span class="regle-etoile">${Ma(20)}${e.regleOblig}</span>
      </section>
      <section class="envies" aria-labelledby="kf-titre-envies">
        <h2 id="kf-titre-envies">${e.proposer}</h2>
        ${i?g`<span class="aide">${e.parentSansBouton}</span>`:y}
        ${a||i&&t.enviesProposees?this._choisirEnvie(a):y}
        ${!a&&!i?g`<span class="aide">${w.enfants.idee.fermee}</span>`:y}
      </section>
    </section>`}});function Wu(e,t){return Math.min(60,Math.max(12,Math.ceil((e+t)/6)*6))}function Gu(e,t,n,r){return Array.from({length:Math.max(0,e)},(e,i)=>Ra(r,n?`reservee`:i<t?`pleine`:`manquante`))}D(`kf-choix-envie`,class extends k{static properties={ctx:{attribute:!1},membre:{attribute:!1},_choisie:{state:!0},_fait:{state:!0},_envoi:{state:!0},_erreur:{state:!0}};demander=()=>Promise.resolve();surRetour=()=>void 0;_finiConfirme=!1;surAutre=()=>void 0;constructor(){super(),this._choisie=null,this._fait=null,this._envoi=!1,this._erreur=null}updated(e){super.updated(e);let t=this.querySelector(`dialog.confirmer-envie`),n=t?.querySelector(`.bandeau-fini`)!=null,r=n&&!this._finiConfirme;if(this._finiConfirme=n,!t)return;let i=!t.open;i&&P(t),(i||r||e.has(`_fait`)&&this._fait)&&t.querySelector(`[data-focus]`)?.focus()}_peutDemander(){let{acteur:e,etat:t}=this.ctx;return wi(e,t.reglages)&&e.membreId===this.membre.id}_envieChoisie(){return this._fait?this._fait:this._choisie?wl(this.ctx.etat,this.membre.id).find(e=>e.id===this._choisie)??null:null}_jour(e){return this.ctx.etat.reglages.boite_a_idees?$c(e,this.ctx.maintenant):null}_toucher(e,t){this._peutDemander()&&t!==`demandee`&&t!==`repos`&&(this._erreur=null,this._fait=null,this._choisie=e.id)}_fermer(){this._choisie=null,this._fait=null,this._erreur=null}async _demander(e){if(!this._envoi&&this.ctx.actif){this._envoi=!0,this._erreur=null;try{await this.demander(e.id),this._fait=e}catch(e){let t=Mt(e);this._erreur=()=>t===null?Ft(e,!1).texte:w.enfants.mesEtoiles.insuffisantes(t)}finally{this._envoi=!1}}}_etatTuile(e,t,n){if(Tl(this.ctx.etat,this.membre.id,e.id))return{etat:`demandee`,manque:0};if(n)return{etat:`repos`,manque:0};let r=Zc(t,e.prix);return{etat:r>0?`loin`:`portee`,manque:r}}_tuile(e,t,n,r){let i=w.enfants.envies,{etat:a,manque:o}=this._etatTuile(e,t,r),s=a===`repos`?e.prix:Y(t),c=!n||a===`demandee`||a===`repos`,l=e.prix>12?16:22;return g`<button
      type="button"
      class="tuile-envie ${a}"
      data-envie=${e.id}
      aria-disabled=${c?`true`:`false`}
      aria-label=${a===`repos`?w.enfants.limite.tuile(e.titre,e.prix):i.tuile(e.titre,e.prix,a===`demandee`,o)}
      @click=${()=>this._toucher(e,a)}
    >
      <span class="haut-tuile">
        ${Gl(e.picto,84,a===`loin`?`terne`:``)}
        <span class="prix-tuile" aria-hidden="true">
          <span class="nombre-prix">${e.prix}${Ra(30,a===`loin`?`manquante`:`pleine`)}</span>
          ${a===`loin`?g`<span class="encore-tuile">${i.encore(o)}${Ra(18,`manquante`)}</span>`:y}
          ${a===`demandee`?g`<span class="badge-demandee">${W(16)}${i.demandee}</span>`:y}
        </span>
      </span>
      <span class="titre-tuile">${e.titre}</span>
      <span class="etoiles-tuile" aria-hidden="true">${Gu(e.prix,s,a===`demandee`,l)}</span>
    </button>`}_tirelire(e){let t=w.enfants.envies,n=w.enfants.mesEtoiles,r=Y(e),i=Yc(e),a=Wu(r,i);return g`<section class="tirelire-envies" aria-labelledby="kf-titre-tirelire-envies">
      <span class="sur-titre">${t.tirelire}</span>
      <h2 id="kf-titre-tirelire-envies" class="solde-envies">
        ${r}<span role="img" aria-label=${w.enfants.etoiles.etoiles}>${H(52)}</span>
      </h2>
      <span class="grille-tirelire" role="img" aria-label=${n.grille(r,i)}>
        ${Array.from({length:a},(e,t)=>Ra(34,t<r?`pleine`:t<r+i?`reservee`:`manquante`))}
      </span>
      ${i?g`<span class="reserve-envies">${W(20)}${w.enfants.etoiles.misesDeCote(i)}</span>`:y}
      <span class="semaine-envies">${Ua()}${n.semaine(Xc(e,this.ctx.maintenant))}</span>
      <span class="regle-envies"><span class="cadre-etoile">${H(26)}</span>${n.regleCoup}</span>
    </section>`}_confirmation(e,t,n){let r=w.enfants.envies,i=this._fait!==null,a=n!==null&&n.fini&&!this._envoi,o=a?e.prix:Y(t),s=i||a?0:Zc(t,e.prix),c=i?g`<span class="rond-demande" aria-hidden="true">${W(70)}</span>
          <h2 id="kf-titre-confirmer-envie">${r.demande}</h2>
          <p class="dire-oui">${r.direOui}</p>
          <span class="rappel-demande">
            ${Gl(e.picto,56)}
            <span class="titre-rappel">${e.titre}</span>
            <span class="etoiles-rappel" role="img" aria-label=${r.misesDeCote(e.prix)}
              >${Gu(e.prix,0,!0,24)}</span
            >
          </span>
          <button type="button" class="retour-envies" data-focus @click=${()=>this._fermer()}>${r.retourListe}</button>`:g`${Gl(e.picto,150,`grand`)}
          <h2 id="kf-titre-confirmer-envie">${e.titre}</h2>
          <span class="etoiles-confirmer" role="img" aria-label=${r.coute(e.prix,s)}
            >${Gu(e.prix,o,!1,e.prix>20?22:e.prix>10?30:38)}</span
          >
          ${this._erreur&&!a?g`<div class="bandeau erreur" role="alert">${this._erreur()}</div>`:y}
          ${n?Hu(a):y}
          ${a||s>0?g`${a?y:g`<span class="encore-confirmer" aria-hidden="true">${r.encore(s)}${Ra(26,`manquante`)}</span>`}
                <button type="button" class="retour-confirmer seul" data-focus @click=${()=>this._fermer()}>
                  ${r.retour}
                </button>`:g`<div class="boutons-confirmer">
                <button type="button" class="retour-confirmer" @click=${()=>this._fermer()}>${r.retour}</button>
                <button
                  type="button"
                  class="je-la-demande"
                  data-focus
                  ?disabled=${this._envoi||!this.ctx.actif}
                  @click=${()=>void this._demander(e)}
                >
                  ${Wa()}${this._envoi?r.envoi:r.confirmer}
                </button>
              </div>`}`;return g`<dialog
      class="confirmer-envie ${i?`fait`:``}"
      aria-labelledby="kf-titre-confirmer-envie"
      @cancel=${e=>{e.preventDefault(),this._fermer()}}
    >
      <div class="corps-confirmer">${c}</div>
    </dialog>`}render(){let e=w.enfants.envies,{etat:t,acteur:n}=this.ctx,r=tl(n,t,this.membre.id),i=Y(r),a=this._peutDemander(),o=n.profil===`parent`,s=wl(t,this.membre.id),c=!t.reglages.boite_a_idees,l=this._envieChoisie(),u=t.reglages.prix_envie,d=this._jour(r),f=a&&d!==null&&d.fini;return g`<section class="ecran-envies" aria-labelledby="kf-titre-choix-envie" data-membre=${this.membre.id}>
      <div class="tete-envies">
        <button type="button" class="retour-envies-tete" @click=${()=>this.surRetour()}>
          ${Ha()}${e.retour}
        </button>
        <h1 id="kf-titre-choix-envie">${e.titre}</h1>
        <span class="espace"></span>
        <span class="qui-envies">
          <kf-avatar .membre=${this.membre} .taille=${64}></kf-avatar>
          <span class="prenom-envies">${this.membre.prenom}</span>
          <span
            class="pastille-solde"
            role="img"
            aria-label=${w.enfants.mesEtoiles.grille(i,Yc(r))}
            >${H(30)}${i}</span
          >
        </span>
      </div>
      <div class="corps-envies">
        ${this._tirelire(r)}
        <section class="region-envies${d?` limitee`:``}" aria-label=${e.region}>
          ${o?g`<p class="aide">${w.enfants.mesEtoiles.parentSansBouton}</p>`:y}
          ${c&&!o?g`<p class="aide fermee-envies">${w.enfants.idee.fermee}</p>`:y}
          ${d?g`<div class="rangee-limite">${Vu(d)}${a?Hu(f):y}</div>`:y}
          ${s.length?g`<div class="grille-envies">
                ${X(s,e=>e.id,e=>this._tuile(e,r,a,f))}
              </div>`:g`<p class="aide aucune-envie">${e.aucune}</p>`}
          ${a?g`<button
                type="button"
                class="autre-envie-bas${f?` repos`:``}"
                aria-disabled=${f?`true`:y}
                @click=${()=>{f||this.surAutre()}}
              >
                ${Aa(26)}<span>${e.autre}</span>
                ${f?g`<span class="visuellement-cache">, ${w.enfants.limite.finiCourt}</span>`:g`<span class="puce-prix-ecrite" aria-hidden="true">${u}${H(20)}</span>
                      <span class="visuellement-cache">${e.autreAide(u)}</span>`}
              </button>`:y}
        </section>
      </div>
      ${l?this._confirmation(l,r,d):y}
    </section>`}});var Ku=`envies:a-repondre`,qu=`envies:proposees`;function Ju(e){return ru(e).filter(e=>e.envie?.etat===`reservee`)}D(`kf-envies-parents`,class extends k{static properties={ctx:{attribute:!1},_feuille:{state:!0},_initial:{state:!0}};appel=()=>Promise.resolve();informer=()=>void 0;surRetour=()=>void 0;surGerer=()=>void 0;constructor(){super(),this._feuille=!1,this._initial=null}updated(e){super.updated(e);let t=this.querySelector(`dialog.feuille-envie`);if(t&&!t.open){P(t);let e=t.querySelector(`kf-formulaire-envie`);e?.updateComplete.then(()=>e.querySelector(`input[name=titre-envie]`)?.focus())}}ouvrirFeuille(){this._initial=Nl(this.ctx.etat),this._feuille=!0}_fermerFeuille(){this._feuille=!1,this._initial=null,this.updateComplete.then(()=>this.querySelector(`.ajouter-envie-flottant`)?.focus())}_ajoutee(e){let t=Dl(e,this.ctx.etat).map(e=>e.prenom),{titre:n,prix:r}=e;this._fermerFeuille(),this.informer(()=>w.enviesParents.ajouteeVue(n,r,t),{libelle:()=>w.parametres.envies.annuler,faire:()=>void this._annuler(e)})}async _annuler(e){let t=this.ctx.etat.enviesProposees?.get(e.id)??e;try{await fl(this.appel,e.id,Math.max(t.version,e.version),!0)}catch(e){let t=Pt(e)??w.erreurs.inattendue;this.informer(()=>t)}}_ligne(e){let t=w.parametres.envies,n=`${Ol(e,this.ctx.etat)}${e.une_seule_fois?` · ${t.uneSeuleFoisCourt}`:``}`;return g`<li class="ligne-envie-parent" data-envie=${e.id}>
      ${Gl(e.picto,40)}
      <span class="textes-envie">
        <span class="titre-envie-param">${e.titre}</span>
        <span class="cible-envie">${n}</span>
      </span>
      <span class="puce-prix-envie" role="img" aria-label=${t.prix(e.prix)}
        >${w.enviesParents.prixCourt(e.prix)}</span
      >
    </li>`}_feuilleHtml(){if(!this._feuille||!this._initial)return y;let e=w.enviesParents;return g`<dialog
      class="feuille-envie"
      aria-labelledby="kf-titre-feuille-envie"
      @cancel=${e=>{e.preventDefault(),this._fermerFeuille()}}
      @click=${e=>pr(e)&&this._fermerFeuille()}
    >
      <div class="corps-feuille-envie">
        <div class="tete-feuille-envie">
          <h2 id="kf-titre-feuille-envie">${w.parametres.envies.ajouter}</h2>
          <button type="button" class="lien gerer-envies" @click=${()=>this.surGerer()}>${e.gerer}</button>
          <button type="button" class="bouton petit fermer-feuille" @click=${()=>this._fermerFeuille()}>
            ${e.fermer}
          </button>
        </div>
        <kf-formulaire-envie
          compact
          .ctx=${this.ctx}
          .envie=${null}
          .initial=${this._initial}
          .appel=${this.appel}
          .surEnregistre=${e=>this._ajoutee(e)}
          .surAnnuler=${()=>this._fermerFeuille()}
        ></kf-formulaire-envie>
      </div>
    </dialog>`}render(){let e=w.enviesParents,{etat:t}=this.ctx,n=Ju(t.tickets.values()),r=Cl(t),i=this.ctx.panneaux;return g`<section class="envies-parents" aria-labelledby="kf-titre-envies-parents">
      <div class="tete-envies-parents">
        <h1 id="kf-titre-envies-parents">${e.titre}</h1>
        <span class="espace"></span>
        <button type="button" class="lien retour-mes-taches" @click=${()=>this.surRetour()}>${e.mesTaches}</button>
      </div>
      <p class="intro-envies">${e.intro}</p>
      <section class="bloc a-repondre${K(i,Ku)}" aria-labelledby="kf-titre-a-repondre">
        ${q(i,{id:Ku,classe:`tete-colonne`,titreId:`kf-titre-a-repondre`,titre:e.aRepondre,nombre:g`<span class="nombre" role="img" aria-label=${e.aRepondreAria(n.length)}
            >${n.length}</span
          >`,resume:n.length?au(n,t):e.rien})}
        ${J(i,Ku,n.length?X(n,e=>e.id,e=>g`<kf-ligne-a-valider .ctx=${this.ctx} .ticket=${e}></kf-ligne-a-valider>`):g`<p class="aide">${e.rien}</p>`)}
      </section>
      <section
        class="bloc liste-envies-parents${K(i,qu)}"
        aria-labelledby="kf-titre-envies-proposees"
      >
        ${q(i,{id:qu,classe:`tete-colonne`,titreId:`kf-titre-envies-proposees`,titre:e.proposees,nombre:g`<span class="mention">${w.parametres.envies.nombre(r.length)}</span>`,actions:g`<button type="button" class="lien gerer-envies" @click=${()=>this.surGerer()}>
            ${e.gerer}
          </button>`})}
        ${J(i,qu,g`<p class="aide">${e.triees}</p>
            ${r.length?g`<ul class="liste-envies-parent">
                  ${X(r,e=>e.id,e=>this._ligne(e))}
                </ul>`:g`<p class="aide">${w.parametres.envies.listeVide(t.reglages.prix_envie)}</p>`}`)}
      </section>
      <button
        type="button"
        class="bouton primaire ajouter-envie-flottant"
        aria-haspopup="dialog"
        aria-expanded=${this._feuille?`true`:`false`}
        ?disabled=${!this.ctx.actif}
        @click=${()=>this.ouvrirFeuille()}
      >
        + ${w.parametres.envies.ajouter}
      </button>
      ${this._feuilleHtml()}
    </section>`}});var Yu=class{envoyer;notifier;changement;_surcouches=/* @__PURE__ */ new Map;_enEnvoi=/* @__PURE__ */ new Set;constructor(e,t,n){this.envoyer=e,this.notifier=t,this.changement=n}get surcouches(){return this._surcouches}get enEnvoi(){return this._enEnvoi}async deplacer(e){let t=e.ticket.id;return!this._enEnvoi.has(t)&&(this._surcouches.set(t,{statut:e.statut,ordre:e.ordre??2**53-1}),this._executer(t,()=>this.envoyer(e),!0))}action(e,t){return this._enEnvoi.has(e)?Promise.resolve(!1):this._executer(e,t,!1)}annulerSurcouches(){this._surcouches.size!==0&&(this._surcouches.clear(),this.changement())}async _executer(e,t,n){this._enEnvoi.add(e),this.changement();let r=!1,i=null;try{await t(),r=!0}catch(e){i=e}return this._surcouches.delete(e),this._enEnvoi.delete(e),this.changement(),r||this.notifier(T(()=>Ft(i,n)),i),r}};function Xu(e,t){if(t.size===0)return e;let n=new Map(e);for(let[e,r]of t){let t=n.get(e);t&&n.set(e,{...t,statut:r.statut,ordre:r.ordre})}return n}var Zu=12e4,Qu=class{surRetour;horloge;delai;_enfant=null;_minuterie=null;constructor(e,t=Ot,n=Zu){this.surRetour=e,this.horloge=t,this.delai=n}get enfantChoisi(){return this._enfant}choisir(e){this._enfant=e,this.activite()}oublier(){this._arreterMinuterie(),this._enfant!==null&&(this._enfant=null,this.surRetour())}activite(){let e=this.delai;this._enfant!==null&&e!==null&&(this._arreterMinuterie(),this._minuterie=this.horloge.setTimeout(()=>{this._minuterie=null,this.oublier()},e))}verifier(e){if(this._enfant===null)return;let t=e.membres.get(this._enfant);(!t||t.role!==`enfant`||t.archive)&&this.oublier()}arreter(){this._arreterMinuterie()}_arreterMinuterie(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}};function $u(e,t){if(e.length===0)return;let n=Math.max(0,Math.min(t,e.length));return n===0?e[0]-1:n===e.length?e[e.length-1]+1:(e[n-1]+e[n])/2}var ed=(e,t,n)=>t>=e.left&&t<=e.right&&n>=e.top&&n<=e.bottom;function td(e,t){if(e.onglet)return e.cartes.length;let n=e.cartes.findIndex(e=>t<(e.rect.top+e.rect.bottom)/2);return n===-1?e.cartes.length:n}function nd(e,t,n,r){let i=[...e].sort((e,t)=>Number(!!t.onglet)-Number(!!e.onglet)).find(e=>ed(e.rect,t,n));return!i||!i.autorisee||!i.onglet&&i.couloir!==r?null:{zone:i,index:td(i,n)}}var rd={nom:`repos`},id=(e,t,n,r)=>Math.hypot(n-e,r-t);function ad(e,t){switch(e.nom){case`repos`:return t.type===`bas`?t.pointeur===`doigt`?{etat:{nom:`arme_doigt`,x0:t.x,y0:t.y},effet:`armer_minuterie`}:{etat:{nom:`arme_souris`,x0:t.x,y0:t.y},effet:`aucun`}:{etat:e,effet:`aucun`};case`arme_souris`:return t.type===`deplace`?id(e.x0,e.y0,t.x,t.y)>4?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`demarrer`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:rd,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:rd,effet:`abandon`}:{etat:e,effet:`aucun`};case`arme_doigt`:return t.type===`minuterie`?{etat:{nom:`glisse`,x:e.x0,y:e.y0},effet:`demarrer`}:t.type===`deplace`?id(e.x0,e.y0,t.x,t.y)>8?{etat:rd,effet:`abandon`}:{etat:e,effet:`aucun`}:t.type===`haut`?{etat:rd,effet:`clic`}:t.type===`annule`||t.type===`echap`?{etat:rd,effet:`abandon`}:{etat:e,effet:`aucun`};case`glisse`:return t.type===`deplace`?{etat:{nom:`glisse`,x:t.x,y:t.y},effet:`suivre`}:t.type===`haut`?{etat:rd,effet:`deposer`}:t.type===`echap`||t.type===`annule`?{etat:rd,effet:`retour`}:{etat:e,effet:`aucun`}}}var od=12,sd=e=>({left:e.left,top:e.top,right:e.right,bottom:e.bottom}),cd=class{hote;options;_etat=rd;_ticket=null;_couloir=``;_carte=null;_pointeurId=null;_minuterie=null;_zones=[];_fantome=null;_decalage={x:0,y:0};_dernier={x:0,y:0};_defilement=null;_animation=null;_clicIgnore=null;_ticketClicIgnore=null;constructor(e,t){this.hote=e,this.options=t,e.addController(this)}get ticketGlisse(){return this._etat.nom===`glisse`?this._ticket:null}hostConnected(){this.hote.addEventListener(`pointerdown`,this._surBas),this.hote.addEventListener(`touchmove`,this._surToucher,{passive:!1})}hostDisconnected(){this.hote.removeEventListener(`pointerdown`,this._surBas),this.hote.removeEventListener(`touchmove`,this._surToucher),this.annuler(),this._finIgnorerClic()}annuler(){this._etat.nom!==`repos`&&this._appliquer({type:`annule`})}_surBas=e=>{if(this._etat.nom!==`repos`||e.pointerType===`mouse`&&e.button!==0)return;let t=e.composedPath(),n=null;for(let e of t)if(e instanceof HTMLElement){if(e.matches(`button, a, input, select, textarea, [data-sans-glisser]`))return;if(e.dataset.carte!==void 0){n=e;break}}if(!n||!n.hasAttribute(`data-glisser`)||!n.dataset.ticket)return;this._ticket=n.dataset.ticket,this._couloir=n.dataset.couloir??``,this._carte=n,this._pointeurId=e.pointerId;let r=e.pointerType===`touch`?`doigt`:e.pointerType===`pen`?`stylet`:`souris`;this._dernier={x:e.clientX,y:e.clientY},this._ecouter(!0),this._appliquer({type:`bas`,x:e.clientX,y:e.clientY,pointeur:r})};_surDeplace=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`deplace`,x:e.clientX,y:e.clientY}))};_surHaut=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&(this._dernier={x:e.clientX,y:e.clientY},this._appliquer({type:`haut`,x:e.clientX,y:e.clientY}))};_surAnnule=e=>{(this._pointeurId===null||e.pointerId===this._pointeurId)&&this._appliquer({type:`annule`})};_surTouche=e=>{e.key===`Escape`&&this._appliquer({type:`echap`})};_surToucher=e=>{this._etat.nom===`glisse`&&e.cancelable&&e.preventDefault()};_avalerClic=e=>{let t=this._ticketClicIgnore;e.composedPath().some(e=>e instanceof HTMLElement&&e.dataset.carte!==void 0&&e.dataset.ticket===t)&&(e.stopPropagation(),e.preventDefault(),this._finIgnorerClic())};_ignorerProchainClic(e){this._finIgnorerClic(),this._ticketClicIgnore=e,window.addEventListener(`click`,this._avalerClic,{capture:!0}),this._clicIgnore=setTimeout(()=>this._finIgnorerClic(),400)}_finIgnorerClic(){window.removeEventListener(`click`,this._avalerClic,{capture:!0}),this._ticketClicIgnore=null,this._clicIgnore!==null&&(clearTimeout(this._clicIgnore),this._clicIgnore=null)}_surMenu=e=>{this._etat.nom!==`repos`&&e.preventDefault()};_ecouter(e){let t=e?`addEventListener`:`removeEventListener`;window[t](`pointermove`,this._surDeplace),window[t](`pointerup`,this._surHaut),window[t](`pointercancel`,this._surAnnule),window[t](`keydown`,this._surTouche),window[t](`contextmenu`,this._surMenu)}_appliquer(e){let{etat:t,effet:n}=ad(this._etat,e);this._etat=t;let r=this._ticket;switch(n){case`armer_minuterie`:this._minuterie=setTimeout(()=>{this._minuterie=null,this._appliquer({type:`minuterie`})},300);break;case`demarrer`:this._demarrer();break;case`suivre`:this._suivre();break;case`clic`:this._terminer(),r&&this.options.surClic(r);break;case`deposer`:{let e=nd(this._zones,this._dernier.x,this._dernier.y,this._couloir);this._terminer(),r&&this.options.surDepot(r,e);break}case`retour`:case`abandon`:this._terminer()}}_relever(){let e=this.options.racine(),t=this._ticket;this._zones=!e||!t?[]:[...e.querySelectorAll(`[data-zone]`)].map(e=>{let n={statut:e.dataset.statut,couloir:e.dataset.couloir??``,onglet:e.hasAttribute(`data-onglet`)};return{id:e.dataset.zone??``,...n,autorisee:this.options.autorisee(t,n),rect:sd(e.getBoundingClientRect()),cartes:[...e.querySelectorAll(`[data-carte]`)].filter(e=>e.dataset.ticket!==t).map(e=>({id:e.dataset.ticket??``,rect:sd(e.getBoundingClientRect())}))}})}_demarrer(){let e=this._carte;if(!e||!this._ticket)return;this._relever();let t=e.getBoundingClientRect();this._decalage={x:this._dernier.x-t.left,y:this._dernier.y-t.top};try{this._pointeurId!==null&&e.setPointerCapture(this._pointeurId)}catch{}let n=e.cloneNode(!0);if(n.removeAttribute(`data-carte`),n.removeAttribute(`data-glisser`),n.removeAttribute(`tabindex`),n.removeAttribute(`id`),n.classList.add(`fantome`),n.setAttribute(`aria-hidden`,`true`),Object.assign(n.style,{position:`fixed`,left:`0px`,top:`0px`,width:`${t.width}px`,pointerEvents:`none`,zIndex:`1000`}),(this.options.racine()?.querySelector(`[data-fantome]`)??null??e.parentElement)?.appendChild(n),this._fantome=n,this._placerFantome(),typeof navigator<`u`&&typeof navigator.vibrate==`function`)try{navigator.vibrate(15)}catch{}this.options.surDebut(this._ticket,this._couloir,this._zones.filter(e=>!e.autorisee||!e.onglet&&e.couloir!==this._couloir).map(e=>e.id)),this._suivre()}_placerFantome(){if(!this._fantome)return;let e=this._dernier.x-this._decalage.x,t=this._dernier.y-this._decalage.y;this._fantome.style.transform=`translate(${e}px, ${t}px) rotate(1.5deg)`}_suivre(){this._placerFantome();let e=nd(this._zones,this._dernier.x,this._dernier.y,this._couloir);this.options.surSurvol(e?{zoneId:e.zone.id,index:e.index}:null),this._preparerDefilement()}_preparerDefilement(){let e=this.options.racine(),{x:t,y:n}=this._dernier;if(this._defilement=null,e){for(let r of e.querySelectorAll(`[data-defile]`)){let e=r.getBoundingClientRect();if(t<e.left||t>e.right||n<e.top||n>e.bottom)continue;let i=0,a=0;if(r.scrollWidth>r.clientWidth&&(t<e.left+48?i=-12:t>e.right-48&&(i=od)),r.scrollHeight>r.clientHeight&&(n<e.top+48?a=-12:n>e.bottom-48&&(a=od)),i||a){this._defilement={el:r,dx:i,dy:a};break}}this._defilement&&this._animation===null&&typeof requestAnimationFrame==`function`&&(this._animation=requestAnimationFrame(this._defiler))}}_defiler=()=>{this._animation=null;let e=this._defilement;e&&this._etat.nom===`glisse`&&(e.el.scrollBy(e.dx,e.dy),this._relever(),this._suivre())};_terminer(){let e=this._fantome!==null;if(this._minuterie!==null&&(clearTimeout(this._minuterie),this._minuterie=null),this._animation!==null&&typeof cancelAnimationFrame==`function`&&cancelAnimationFrame(this._animation),this._animation=null,this._defilement=null,this._ecouter(!1),this._fantome?.remove(),this._fantome=null,this._carte&&this._pointeurId!==null)try{this._carte.releasePointerCapture(this._pointeurId)}catch{}this._carte=null,this._pointeurId=null,this._zones=[],this._etat=rd,e&&(this._ticket&&this._ignorerProchainClic(this._ticket),this.options.surFin()),this._ticket=null}},ld=o`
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
  /* 1.6.0 : la roue des Paramètres finit la dernière ligne, à droite, avec la
     même marge que le menu à gauche (elle touchait le bord). */
  .etroit .entete:not(.entete-enfants) .roue {
    order: 30;
    flex: none;
    margin-left: auto;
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
    background: #6b7785;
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
    color: color-mix(in srgb, var(--kf-texte-2) 50%, var(--kf-texte));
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
  .notification.douce .bouton-icone {
    border-color: #b07a00;
    background: transparent;
    color: #5c4400;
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
    background: color-mix(in srgb, #6d3fc0 70%, var(--kf-texte));
    border-color: color-mix(in srgb, #6d3fc0 70%, var(--kf-texte));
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
  .case-etoile.libre .etoile-svg path {
    stroke: color-mix(in srgb, #b3aa92 70%, var(--kf-texte));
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
    color: color-mix(in srgb, #5b34a3 50%, var(--kf-texte));
  }
  .corps-valider .genre-envie {
    color: color-mix(in srgb, #7a5600 50%, var(--kf-texte));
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
  .prix-envie-param .aide {
    color: color-mix(in srgb, var(--kf-texte-2) 50%, var(--kf-texte));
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
    color: color-mix(in srgb, #5b34a3 50%, var(--kf-texte));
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
`,ud=o`
  :host {
    --kf-envie-or: #f7c234;
    --kf-envie-or-bord: #b07a00;
    --kf-envie-pale: #f3e2a8;
    --kf-envie-gris: #7d8896;
    --kf-envie-violet: #6d3fc0;
    --kf-envie-violet-fonce: #4a2a86;
    --kf-envie-vert: #1f7a45;
    --kf-envie-vert-fonce: #145230;
    --kf-envie-jaune: color-mix(in srgb, #f7c234 22%, var(--kf-surface));
    --kf-envie-jaune-bord: color-mix(in srgb, #e0b43a 55%, var(--kf-surface));
  }
  kf-choix-envie,
  kf-param-envies,
  kf-formulaire-envie,
  kf-envies-parents {
    display: block;
    min-width: 0;
  }

  /* Étoiles des envies : pleine, mise de côté (pâle), manquante (pointillé). */
  .etoile-envie {
    flex: none;
  }
  .etoile-envie.pleine path {
    fill: var(--kf-envie-or);
    stroke: var(--kf-envie-or-bord);
  }
  .etoile-envie.reservee path {
    fill: var(--kf-envie-pale);
    stroke: var(--kf-envie-or-bord);
  }
  .etoile-envie.manquante path {
    fill: var(--kf-surface);
    stroke: color-mix(in srgb, var(--kf-envie-gris) 70%, var(--kf-texte));
  }

  .picto-envie {
    flex: none;
    display: inline-grid;
    place-items: center;
    border-radius: 28%;
    line-height: 1;
    /* Icône mdi : la pastille est pâle avec tous les thèmes. */
    color: #17212c;
  }
  .picto-envie.terne {
    opacity: 0.6;
    filter: grayscale(0.7);
  }

  /* ------------------------------------------------------------------ */
  /* « Choisis une envie » (maquette EnviesEnfant) */

  .ecran-envies {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px 24px 22px;
    border-radius: 28px;
    background: color-mix(in srgb, #f7c234 10%, var(--kf-surface));
    border: 2px solid var(--kf-envie-jaune-bord);
  }
  .tete-envies {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 16px;
    min-height: 64px;
  }
  .tete-envies h1 {
    margin: 0;
    font-size: 34px;
    font-weight: 800;
  }
  .tete-envies .espace {
    flex: 1;
  }
  .panneau .retour-envies-tete {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 56px;
    padding: 0 20px 0 14px;
    border-radius: 99px;
    border: 2px solid var(--kf-envie-jaune-bord);
    background: var(--kf-surface);
    color: var(--kf-texte);
    font: inherit;
    font-size: 17px;
    font-weight: 800;
    cursor: pointer;
  }
  .qui-envies {
    display: inline-flex;
    align-items: center;
    gap: 12px;
  }
  .prenom-envies {
    font-size: 28px;
    font-weight: 800;
  }
  .pastille-solde {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 52px;
    padding: 0 16px 0 12px;
    box-sizing: border-box;
    border-radius: 99px;
    background: #fff3c4;
    border: 2px solid #f1d36b;
    color: #5c4400;
    font-size: 28px;
    font-weight: 800;
  }
  .corps-envies {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
    gap: 22px;
    min-height: 0;
  }
  .tirelire-envies {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 20px;
    border-radius: 30px;
    background: var(--kf-surface);
    border: 3px solid var(--kf-envie-jaune-bord);
  }
  .sur-titre {
    font-size: 15px;
    font-weight: 800;
    color: var(--kf-texte-2);
  }
  .solde-envies {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 60px;
    font-weight: 800;
    line-height: 1;
  }
  .grille-tirelire {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 4px;
    padding: 10px;
    border-radius: 18px;
    background: var(--kf-envie-jaune);
  }
  .grille-tirelire .etoile-envie {
    width: 100%;
  }
  .reserve-envies,
  .semaine-envies {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 800;
  }
  .reserve-envies {
    color: color-mix(in srgb, #5b34a3 50%, var(--kf-texte));
  }
  .semaine-envies {
    color: color-mix(in srgb, #1a6b3c 50%, var(--kf-texte));
  }
  .regle-envies {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 18px;
    background: color-mix(in srgb, #1a6b3c 12%, var(--kf-surface));
    font-size: 16px;
    font-weight: 800;
  }
  .cadre-etoile {
    width: 40px;
    height: 40px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 14px;
    background: var(--kf-surface);
    border: 2px solid #f1d36b;
    box-sizing: border-box;
  }
  .region-envies {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .grille-envies {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-auto-rows: minmax(250px, auto);
    gap: 16px;
    max-height: 536px;
    overflow-y: auto;
    overscroll-behavior: contain;
    touch-action: pan-y;
    padding: 2px 2px 8px;
  }
  .panneau .tuile-envie {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px 18px;
    border-radius: 26px;
    border: 3px solid #f1d36b;
    background: var(--kf-surface);
    box-shadow: 0 5px 0 #f1dc8c;
    font: inherit;
    color: var(--kf-texte);
    text-align: left;
    cursor: pointer;
  }
  .panneau .tuile-envie.loin {
    border-color: var(--kf-bordure);
    box-shadow: 0 5px 0 var(--kf-bordure);
    background: color-mix(in srgb, var(--kf-surface-2) 55%, var(--kf-surface));
    cursor: default;
  }
  .panneau .tuile-envie.demandee {
    border-color: #a98ae0;
    box-shadow: 0 5px 0 #d9cdf3;
    cursor: default;
  }
  .haut-tuile {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    width: 100%;
  }
  .prix-tuile {
    margin-left: auto;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
  }
  .nombre-prix {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 34px;
    font-weight: 800;
    line-height: 1;
    color: color-mix(in srgb, #5c4400 50%, var(--kf-texte));
  }
  .tuile-envie.loin .nombre-prix {
    color: var(--kf-texte-2);
  }
  .encore-tuile,
  .encore-confirmer {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px 3px 12px;
    border-radius: 99px;
    background: #eef1f5;
    color: #4b5866;
    font-size: 16px;
    font-weight: 800;
  }
  .badge-demandee {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 12px;
    border-radius: 99px;
    background: #ede4fb;
    color: #5b34a3;
    font-size: 15px;
    font-weight: 800;
  }
  .titre-tuile {
    font-size: 20px;
    font-weight: 800;
    line-height: 1.2;
  }
  .tuile-envie.loin .titre-tuile {
    color: var(--kf-texte-2);
  }
  .etoiles-tuile,
  .etoiles-rappel {
    margin-top: auto;
    display: flex;
    flex-wrap: wrap;
    gap: 2px 3px;
  }
  .panneau .autre-envie-bas {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 64px;
    border-radius: 22px;
    border: 3px dashed #d9b84a;
    background: var(--kf-surface);
    color: var(--kf-texte);
    font: inherit;
    font-size: 20px;
    font-weight: 800;
    cursor: pointer;
  }
  .puce-prix-ecrite {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 12px;
    border-radius: 99px;
    background: #fff3c4;
    color: #5c4400;
  }
  /* P3-k : envies par jour. Jetons et bandeau mêlés au texte du thème, pour
     garder 3:1 (jetons) et 4,5:1 (texte) en clair comme en sombre. */
  .rangee-limite {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 18px;
    min-height: 52px;
  }
  .jetons-envies {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .jeton-envie {
    flex: none;
  }
  .jeton-envie circle {
    stroke: color-mix(in srgb, var(--kf-envie-violet) 70%, var(--kf-texte));
    fill: var(--kf-surface);
  }
  .jeton-envie path {
    stroke: color-mix(in srgb, var(--kf-envie-violet) 70%, var(--kf-texte));
    fill: none;
  }
  .jeton-envie.plein circle {
    fill: color-mix(in srgb, var(--kf-envie-violet) 70%, var(--kf-texte));
  }
  .jeton-envie.plein path {
    stroke: var(--kf-surface);
    fill: var(--kf-surface);
  }
  .annonce-fini {
    display: flex;
    min-width: 0;
  }
  .rangee-limite .annonce-fini {
    flex: 1 1 320px;
  }
  .bandeau-fini {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    box-sizing: border-box;
    padding: 4px 18px 4px 6px;
    border-radius: 26px;
    border: 2px solid color-mix(in srgb, var(--kf-envie-violet) 45%, var(--kf-surface));
    background: color-mix(in srgb, var(--kf-envie-violet) 12%, var(--kf-surface));
    color: color-mix(in srgb, var(--kf-envie-violet-fonce) 45%, var(--kf-texte));
    font-size: 20px;
    font-weight: 800;
    line-height: 1.2;
    text-align: left;
  }
  .rond-lune {
    flex: none;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--kf-envie-violet-fonce);
    color: #ffe08a;
  }
  .rond-lune svg {
    width: 26px;
    height: 26px;
  }
  .panneau .tuile-envie.repos {
    border-color: var(--kf-bordure);
    box-shadow: none;
    background: color-mix(in srgb, var(--kf-envie-violet) 5%, var(--kf-surface));
    cursor: default;
  }
  .tuile-envie.repos .picto-envie,
  .tuile-envie.repos .etoile-envie {
    opacity: 0.55;
  }
  .tuile-envie.repos .titre-tuile,
  .tuile-envie.repos .nombre-prix {
    color: var(--kf-texte-2);
  }
  .panneau .autre-envie-bas.repos {
    border: 2px solid var(--kf-bordure);
    color: var(--kf-texte-2);
    cursor: default;
  }
  .panneau .bouton-envie.fini {
    background: var(--kf-envie-violet-fonce);
    color: #ffffff;
    box-shadow: 0 5px 0 #2c1856;
  }
  .lune-envie {
    display: inline-flex;
    color: #ffe08a;
  }
  .confirmer-envie .annonce-fini {
    align-self: stretch;
  }
  /* Avec une limite, la rangée des jetons prend sa place sur celle des tuiles
     (tablette de 800 px de haut). */
  .region-envies.limitee .grille-envies {
    grid-auto-rows: minmax(218px, auto);
    max-height: 472px;
  }
  .fermee-envies,
  .aucune-envie {
    font-size: 18px;
    font-weight: 700;
  }

  /* Confirmation et « Demandé ! » */
  dialog.confirmer-envie {
    width: min(660px, calc(100vw - 32px));
    box-sizing: border-box;
    padding: 30px 34px 32px;
    border: 0;
    border-radius: 40px;
    background: var(--kf-surface);
    color: var(--kf-texte);
    box-shadow:
      0 10px 0 #f1dc8c,
      0 30px 60px rgba(27, 36, 51, 0.3);
  }
  dialog.confirmer-envie::backdrop {
    background: rgba(27, 36, 51, 0.45);
  }
  .corps-confirmer {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    text-align: center;
  }
  .corps-confirmer h2 {
    margin: 0;
    font-size: 36px;
    font-weight: 800;
    line-height: 1.15;
  }
  .confirmer-envie.fait h2 {
    font-size: 46px;
  }
  .etoiles-confirmer {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px;
    max-width: 560px;
  }
  .boutons-confirmer {
    display: flex;
    gap: 16px;
    width: 100%;
    margin-top: 6px;
  }
  .retour-confirmer,
  .je-la-demande,
  .retour-envies {
    min-height: 84px;
    border-radius: 28px;
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }
  .retour-confirmer {
    flex: 1;
    border: 3px solid #f1dc8c;
    background: var(--kf-surface);
    color: var(--kf-texte);
    font-size: 22px;
  }
  .retour-confirmer.seul {
    flex: none;
    min-width: 260px;
    min-height: 76px;
  }
  .je-la-demande {
    flex: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    border: 0;
    background: var(--kf-envie-vert);
    color: #ffffff;
    font-size: 30px;
    box-shadow: 0 6px 0 var(--kf-envie-vert-fonce);
  }
  .je-la-demande:disabled {
    opacity: 0.6;
  }
  .encore-confirmer {
    padding: 6px 18px;
    font-size: 22px;
  }
  .rond-demande {
    width: 130px;
    height: 130px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--kf-envie-violet);
    color: #ffffff;
    box-shadow: 0 8px 0 var(--kf-envie-violet-fonce);
  }
  .dire-oui {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
    color: color-mix(in srgb, #4b3a78 50%, var(--kf-texte));
  }
  .rappel-demande {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 18px;
    border-radius: 24px;
    background: color-mix(in srgb, #6d3fc0 7%, var(--kf-surface));
    border: 2px solid #d9cdf3;
    text-align: left;
  }
  .titre-rappel {
    font-size: 20px;
    font-weight: 800;
  }
  .etoiles-rappel {
    max-width: 220px;
    margin-top: 0;
  }
  .retour-envies {
    min-height: 72px;
    padding: 0 34px;
    border: 0;
    border-radius: 99px;
    background: var(--kf-envie-violet);
    color: #ffffff;
    font-size: 22px;
    box-shadow: 0 5px 0 var(--kf-envie-violet-fonce);
  }

  /* Téléphone : une colonne, tuiles sur deux colonnes. */
  .etroit .ecran-envies {
    padding: 12px;
    border-radius: 20px;
  }
  .etroit .tete-envies h1 {
    font-size: 24px;
  }
  .etroit .prenom-envies {
    font-size: 20px;
  }
  .etroit .corps-envies {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
  /* La tirelire tient sur une ligne : les envies restent à l'écran. */
  .etroit .tirelire-envies {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    padding: 10px 14px;
    gap: 6px 14px;
    border-radius: 20px;
  }
  .etroit .solde-envies {
    font-size: 32px;
  }
  .etroit .solde-envies svg {
    width: 30px;
    height: 30px;
  }
  .etroit .grille-tirelire,
  .etroit .regle-envies {
    display: none;
  }
  .etroit .grille-envies {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: auto;
    gap: 10px;
    max-height: none;
  }
  .etroit .region-envies.limitee .grille-envies {
    grid-auto-rows: auto;
    max-height: none;
  }
  .etroit .tuile-envie {
    padding: 10px;
  }
  .etroit .haut-tuile {
    gap: 6px;
  }
  .etroit .tuile-envie .picto-envie:not(.grand) {
    width: 48px !important;
    height: 48px !important;
    font-size: 30px !important;
  }
  /* Téléphone : « Demandée » par son sablier seul (le bord violet et le nom accessible le disent). */
  .etroit .badge-demandee {
    font-size: 0;
    padding: 4px 6px;
  }
  .etroit .encore-tuile {
    padding: 2px 8px;
    font-size: 14px;
  }
  .etroit .nombre-prix {
    font-size: 26px;
  }
  .etroit .titre-tuile {
    font-size: 17px;
  }
  .etroit dialog.confirmer-envie {
    padding: 22px 18px;
    border-radius: 28px;
  }
  .etroit .corps-confirmer h2 {
    font-size: 26px;
  }
  .etroit .je-la-demande {
    font-size: 22px;
  }

  /* « Mes étoiles » : le bouton « Choisir une envie » prend la largeur. */
  .mes-etoiles .vers-liste {
    align-self: flex-start;
  }

  /* ------------------------------------------------------------------ */
  /* Paramètres : « Envies proposées par les parents » (maquette ParametresEnvies) */

  .param-envies {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 12px;
    padding: 14px;
    border-radius: 12px;
    border: 1px solid #eadfb4;
    background: color-mix(in srgb, #f7c234 6%, var(--kf-surface));
  }
  .tete-param-envies {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 12px;
  }
  .tete-param-envies h3 {
    margin: 0;
    font-size: 16px;
  }
  .compte-envies {
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .liste-param-envies,
  .liste-envies-parent {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .ligne-param-envie {
    display: flex;
    /* 1.6.0 : au téléphone, les boutons passent à la ligne au lieu d'élargir
       toutes les cartes des Paramètres (« Supprimer » était coupé). */
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    border-radius: 10px;
    border: 1px solid #eadfb4;
    background: var(--kf-surface);
  }
  .ligne-param-envie.courante {
    border-color: var(--kf-primaire);
  }
  .ligne-param-envie.glissee {
    opacity: 0.6;
  }
  .poignee-envie {
    flex: none;
    min-width: 32px;
    min-height: 44px;
    border: 0;
    background: none;
    color: var(--kf-texte-2);
    cursor: grab;
    touch-action: none;
  }
  .modifier-envie {
    /* Base de 160 px : quand la ligne est trop étroite, le prix et « Retirer »
       passent à la ligne suivante au lieu d'écraser le titre. */
    flex: 1 1 160px;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 2px 4px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .textes-envie {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .titre-envie-param {
    font-weight: 700;
  }
  .cible-envie {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 6px;
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .etiquette-une-fois {
    padding: 1px 8px;
    border-radius: 99px;
    background: #e1ebfa;
    color: #174a94;
    font-size: 12px;
    font-weight: 700;
  }
  .prix-ligne-envie {
    flex: none;
    /* Seul sur sa ligne (téléphone) : le prix et « Retirer » à droite. */
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  /* Relecture P3-h (5) : − et + attendent la réponse ; le focus reste sur le bouton. */
  .prix-ligne-envie .bouton-icone[aria-disabled="true"] {
    opacity: 0.5;
    cursor: progress;
  }
  .valeur-prix-envie {
    min-width: 42px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-weight: 800;
  }
  .resume-envies {
    margin: 0;
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .statut-envies {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    padding: 8px 12px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--kf-primaire) 8%, var(--kf-surface));
  }
  .ajouter-envie {
    align-self: flex-start;
    min-height: 40px;
    padding: 0 14px;
    border-radius: 99px;
    border: 1px dashed var(--kf-primaire);
    background: var(--kf-surface);
    color: var(--kf-primaire);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  /* Formulaire d'une envie */
  .formulaire-envie {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    border-radius: 12px;
    border: 1px solid #c7d7f2;
    background: var(--kf-surface);
  }
  .formulaire-envie h3 {
    margin: 0;
    font-size: 16px;
  }
  .idees-envie {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .liste-idees {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .prefixe-idees {
    color: var(--kf-texte-2);
    font-size: 13px;
  }
  .idee-envie {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 12px;
    border-radius: 99px;
    border: 1px solid #c9d1db;
    background: var(--kf-surface);
    color: inherit;
    font: inherit;
    font-size: 13px;
    cursor: pointer;
  }
  .idee-envie[aria-pressed="true"] {
    border-color: var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 12%, var(--kf-surface));
  }
  .ligne-picto-titre,
  .ligne-prix-pour {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 12px 16px;
  }
  .champ-envie {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .champ-titre-envie {
    flex: 1 1 240px;
  }
  .champ-titre-envie .champ {
    min-height: 44px;
  }
  .bouton-picto-envie {
    min-width: 56px;
    min-height: 56px;
    padding: 2px;
    border-radius: 14px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    cursor: pointer;
  }
  .enfants-envie {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .enfant-envie {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 12px 0 4px;
    border-radius: 99px;
    border: 2px solid var(--kf-bordure);
    background: var(--kf-surface);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .enfant-envie[aria-pressed="true"] {
    border-color: var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 10%, var(--kf-surface));
  }
  .case-une-fois {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    cursor: pointer;
  }
  .case-une-fois input {
    width: 22px;
    height: 22px;
    margin: 2px 0 0;
  }
  .texte-une-fois {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .boutons-envie {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  /* ------------------------------------------------------------------ */
  /* Écran « Envies » d'un parent (maquette EnviesMobile) */

  .envies-parents {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 16px 16px 96px;
    border-radius: 20px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
    position: relative;
  }
  .tete-envies-parents {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .tete-envies-parents h1 {
    margin: 0;
    font-size: 26px;
  }
  .tete-envies-parents .espace,
  .liste-envies-parents .espace {
    flex: 1;
  }
  .intro-envies {
    margin: 0;
    color: var(--kf-texte-2);
  }
  .ligne-envie-parent {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 4px;
    border-bottom: 1px solid var(--kf-bordure);
  }
  .ligne-envie-parent .textes-envie {
    flex: 1;
  }
  .puce-prix-envie {
    flex: none;
    padding: 2px 10px;
    border-radius: 99px;
    background: #fff3c4;
    color: #5c4400;
    font-weight: 800;
  }
  .ajouter-envie-flottant {
    position: sticky;
    bottom: 16px;
    align-self: flex-end;
    min-height: 52px;
    padding: 0 20px;
    border-radius: 99px;
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.25);
  }
  .bouton-envies-parents {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-left: auto;
  }
  dialog.feuille-envie {
    width: min(640px, 100vw);
    max-width: 100vw;
    max-height: 92vh;
    margin: auto auto 0;
    box-sizing: border-box;
    padding: 0;
    border: 0;
    border-radius: 24px 24px 0 0;
    background: var(--kf-surface);
    color: var(--kf-texte);
  }
  dialog.feuille-envie::backdrop {
    background: rgba(15, 23, 42, 0.38);
  }
  .corps-feuille-envie {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px 16px 20px;
  }
  .tete-feuille-envie {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .tete-feuille-envie h2 {
    flex: 1;
    margin: 0;
    font-size: 20px;
  }
  .formulaire-envie.compact {
    padding: 0;
    border: 0;
  }
  .formulaire-envie.compact .enregistrer-envie {
    flex: 1;
    min-height: 52px;
  }
`,dd=o`
  :host {
    --kf-filtre-fond: color-mix(in srgb, var(--kf-primaire) 12%, var(--kf-surface));
    --kf-filtre-bord: color-mix(in srgb, var(--kf-primaire) 75%, var(--kf-texte));
    --kf-filtre-lien: color-mix(in srgb, var(--kf-primaire) 50%, var(--kf-texte));
  }
  /* Bouton, compteur, panneau et puces sont placés par la barre qui les contient. */
  kf-filtres {
    display: contents;
  }
  .bouton-filtrer {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    margin-left: auto;
    padding: 0 14px;
    border: 1px solid var(--kf-bordure);
    border-radius: 10px;
    background: var(--kf-surface);
    color: var(--kf-texte);
    font-size: 14px;
    font-weight: 700;
    white-space: nowrap;
  }
  .bouton-filtrer.actif {
    border-color: var(--kf-filtre-bord);
    background: var(--kf-filtre-fond);
  }
  .bouton-filtrer svg,
  .puce-active svg {
    flex: none;
  }
  .bouton-filtrer[aria-expanded="true"] .chevron-filtrer {
    transform: rotate(180deg);
  }
  kf-filtres .compteur {
    margin-left: 0;
  }
  /* Vide, il reste une zone d'annonce, mais ne décale plus le bouton. */
  kf-filtres .compteur:empty {
    position: absolute;
  }
  /* Le bouton seul sur son rang : pas de cadre vide autour. */
  .rang-filtrer:not(:has(.panneau-filtres, .puces-actives)) {
    padding: 0;
    border-color: transparent;
    background: transparent;
  }
  .panneau-filtres {
    flex: 1 1 100%;
    display: flex;
    flex-wrap: wrap;
    gap: 12px 28px;
    padding-top: 12px;
    border-top: 1px solid var(--kf-bordure);
  }
  .critere {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }
  .puces-actives {
    flex: 1 1 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .puce-active {
    max-width: 100%;
    border-color: var(--kf-filtre-bord);
    background: var(--kf-filtre-fond);
    color: var(--kf-texte);
    font-weight: 700;
  }
  .nom-puce {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .lien-filtres {
    min-height: 44px;
    padding: 0 8px;
    border: 0;
    background: transparent;
    color: var(--kf-filtre-lien);
    font-size: 14px;
    font-weight: 700;
  }
  .vide-filtres {
    flex: 1 1 100%;
    margin: 0;
    font-weight: 600;
  }

  /* Téléphone : le bouton à droite du titre, le compteur et les puces dessous. */
  .rang-filtrer-mobile {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 12px;
  }
  .rang-filtrer-mobile .titre-mes-taches {
    flex: 1;
    min-width: 0;
  }
  .rang-filtrer-mobile .compteur {
    flex: 1;
    order: -1;
    font-size: 14px;
  }
  .rang-filtrer-mobile.avec-titre .compteur {
    flex: 1 1 100%;
    order: 0;
    margin-top: 4px;
  }
  .rang-filtrer-mobile .puces-actives {
    gap: 8px;
    margin-top: 8px;
  }
  .rang-filtrer-mobile .lien-filtres {
    padding: 0 4px;
  }
  .liste-mobile .vide .lien-filtres {
    display: block;
    margin: 4px auto 0;
  }

  /* Téléphone : feuille du bas, pied fixe, corps qui défile. */
  dialog.feuille-filtres {
    position: fixed;
    inset: auto 0 0;
    width: 100%;
    max-width: none;
    max-height: calc(100dvh - 48px);
    margin: 0;
    border: 0;
    border-radius: 20px 20px 0 0;
    overflow: hidden;
    box-shadow: 0 -8px 24px rgba(20, 32, 48, 0.2);
  }
  .cadre-feuille-filtres {
    display: flex;
    flex-direction: column;
    max-height: calc(100dvh - 48px);
  }
  .tete-filtres {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px 6px;
  }
  .tete-filtres h2 {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 20px;
    overflow-wrap: anywhere;
  }
  .tete-filtres h2:focus {
    outline: none;
  }
  .corps-filtres {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 4px 16px 12px;
  }
  .corps-filtres > * {
    flex: none;
  }
  .corps-filtres .recherche input {
    flex: 1;
    width: auto;
    min-width: 0;
    font-size: 16px;
  }
  .corps-filtres .etiquette-filtre {
    font-size: 13px;
    letter-spacing: 0;
    text-transform: none;
  }
  .corps-filtres .groupe-puces {
    gap: 8px;
  }
  .corps-filtres .puce {
    padding: 0 14px;
    font-size: 14px;
  }
  .corps-filtres .puce[aria-pressed="true"] {
    border-color: var(--kf-filtre-bord);
  }
  .pied-filtres {
    padding: 12px 16px max(18px, env(safe-area-inset-bottom));
    border-top: 1px solid var(--kf-bordure);
  }
  .voir-filtres {
    width: 100%;
    min-height: 50px;
    border-radius: 14px;
    font-size: 16px;
  }
`,fd=o`
  :host {
    --kf-modele-bleu: var(--primary-color, #1f62c4);
    --kf-modele-voile: rgba(15, 23, 42, 0.38);
    --kf-modele-filet: #eef1f5;
    --kf-modele-message: #17212c;
    --kf-modele-action: #93c5fd;
    /* Fonds mêlés à celui du thème : le texte du thème y reste lisible, en clair comme en sombre. */
    --kf-modele-encadre: color-mix(in srgb, #3b82f6 5%, var(--kf-surface));
    --kf-modele-encadre-bord: #c7d7f2;
    --kf-modele-segments: var(--kf-surface-2);
    /* Encadré « En clair » et modèle ouvert : fond mêlé à celui du thème, lisible aussi en thème sombre. */
    --kf-modele-clair: color-mix(in srgb, #3b82f6 10%, var(--kf-surface));
    --kf-modele-cree: color-mix(in srgb, #3b82f6 5%, var(--kf-surface));
    --kf-modele-cree-bord: #9ec0ef;
    --kf-modele-danger: color-mix(in srgb, #a8203f 50%, var(--kf-texte));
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
    color: color-mix(in srgb, var(--kf-alerte) 50%, var(--kf-texte));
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
    color: #174a94;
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
    background: var(--kf-modele-clair);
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
`,pd=o`
  :host {
    --kf-verif-violet: #5b34a3;
    --kf-verif-violet-fond: #ede4fb;
    --kf-verif-violet-bord: #a98ae0;
    --kf-verif-attente-fond: #f5f0fd;
    --kf-verif-etoile: #6b7785;
    --kf-verif-etoile-fond: #e4e8ed;
    --kf-verif-valider: #21804a;
    --kf-verif-refaire: #7a3410;
    --kf-verif-refaire-fond: #fff0e0;
    --kf-verif-mot-fond: #fff4e8;
    --kf-verif-mot-bord: #f6c99a;
    /* Encadré « En clair » : fond mêlé à celui du thème, lisible aussi en thème sombre. */
    --kf-verif-clair: color-mix(in srgb, #3b82f6 10%, var(--kf-surface));
    --kf-verif-felicitation: #6d3fc0;
  }

  /* Étoile grise en pointillés */
  .etoile-attente-svg {
    flex: none;
    display: inline-block;
    vertical-align: middle;
  }
  .etoile-attente-svg path {
    fill: var(--kf-verif-etoile-fond);
    stroke: var(--kf-verif-etoile);
  }

  /* En-tête : « À vérifier (N) » */
  .icone-a-verifier {
    display: inline-flex;
    flex: none;
  }
  .nombre-a-verifier {
    background: #9a6a00;
  }

  /* Carte du tableau : marque et « à refaire » */
  .marque-verifier {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    color: var(--kf-verif-etoile);
    line-height: 1.35;
  }
  .carte.a-verifier {
    border-style: dashed;
    border-color: var(--kf-verif-violet-bord);
  }
  .carte.a-refaire {
    border-color: var(--kf-verif-mot-bord);
  }
  .badge-a-refaire,
  .puce-enfant.a-refaire {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--kf-verif-refaire-fond);
    color: var(--kf-verif-refaire);
    font-size: 12px;
    font-weight: 800;
  }
  .puce-enfant.a-refaire {
    padding: 3px 10px;
    font-size: 13px;
  }
  .mot-parent {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    min-width: 0;
  }
  .mot-parent kf-avatar {
    flex: none;
  }
  .bulle-mot {
    position: relative;
    flex: 1;
    min-width: 0;
    padding: 6px 10px;
    border-radius: 12px;
    border: 1.5px solid var(--kf-verif-mot-bord);
    background: var(--kf-verif-mot-fond);
    color: var(--kf-verif-refaire);
    font-size: 13px;
    font-weight: 700;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .carte-enfant .bulle-mot,
  .ligne-enfant .bulle-mot {
    font-size: 15px;
  }

  /* Mode enfants : étoile en attente, « Papa ou maman va vérifier » */
  .coin-etoile.attente {
    border: 2px dashed var(--kf-verif-violet-bord);
  }
  .carte-enfant.a-refaire {
    border-color: var(--kf-verif-mot-bord);
  }
  .boite-attente {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 14px;
    border: 2px dashed var(--kf-verif-violet-bord);
    background: var(--kf-verif-attente-fond);
    color: var(--kf-verif-violet);
    font-size: 15px;
    font-weight: 800;
  }
  .pastille-attente {
    flex: none;
    align-self: center;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 36px;
    padding: 0 10px;
    border-radius: 99px;
    border: 2px dashed var(--kf-verif-violet-bord);
    background: var(--kf-surface);
    color: color-mix(in srgb, var(--kf-verif-violet) 50%, var(--kf-texte));
    font-size: 18px;
    font-weight: 800;
    line-height: 1;
  }
  .tirelire-total .pastille-attente {
    margin-left: 6px;
  }
  .felicitation.attente {
    background: var(--kf-verif-felicitation);
  }

  /* Écran et bloc « À vérifier » */
  kf-coups-a-verifier,
  kf-ligne-a-verifier,
  kf-a-verifier,
  kf-param-limite-envies,
  kf-param-verification {
    display: block;
    min-width: 0;
  }
  .coups-a-verifier {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 760px;
    padding: 18px 20px 24px;
    border-radius: 20px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
  }
  .etroit .coups-a-verifier {
    padding: 12px;
    border-radius: 16px;
  }
  .tete-verifier h1 {
    margin: 0;
    font-size: 24px;
  }
  .nombre-verifier {
    min-width: 26px;
    padding: 2px 9px;
    border-radius: 99px;
    background: #9a6a00;
    color: #ffffff;
    font-size: 14px;
    font-weight: 800;
    text-align: center;
  }
  .intro-verifier,
  .note-verifier {
    margin: 0;
    font-size: 14px;
    color: var(--kf-texte-2);
  }
  .liste-a-verifier {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .vide-verifier {
    margin: 0;
    padding: 22px 16px;
    border-radius: 14px;
    border: 2px dashed var(--kf-bordure);
    text-align: center;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .ligne-verifier {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    border-radius: 14px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    box-shadow: 0 1px 2px rgba(23, 33, 44, 0.06);
  }
  .bloc.a-verifier .ligne-verifier {
    margin-top: 8px;
  }
  .haut-verifier {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }
  .avatars-verifier {
    flex: none;
    display: flex;
  }
  .avatars-verifier > * + * {
    margin-left: -10px;
  }
  .corps-verifier {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .qui-verifier {
    font-size: 13px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .panneau .titre-verifier {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 16px;
    font-weight: 800;
    text-align: left;
    cursor: pointer;
  }
  .titre-verifier .titre {
    overflow-wrap: anywhere;
  }
  .projet-verifier {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .actions-verifier,
  .actions-refus,
  .actions-bandeau-verifier {
    display: flex;
    gap: 10px;
  }
  .actions-verifier .bouton,
  .actions-refus .bouton {
    flex: 1;
    min-height: 44px;
    justify-content: center;
  }
  .actions-refus .renvoyer {
    flex: 2;
  }
  .panneau .valider-verif {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border-color: var(--kf-verif-valider);
    background: var(--kf-verif-valider);
    color: #ffffff;
    font-weight: 800;
  }
  .panneau .pas-encore {
    font-weight: 700;
  }
  .refus-verifier {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
  }
  .libelle-mot {
    font-weight: 700;
  }
  .mot-verifier {
    width: 100%;
    box-sizing: border-box;
    resize: vertical;
    font: inherit;
  }
  .aide-refus,
  .aide-mixte {
    margin: 0;
  }

  /* Fiche */
  .bandeau-verifier {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    border: 2px dashed var(--kf-verif-violet-bord);
    background: color-mix(in srgb, #6d3fc0 7%, var(--kf-surface));
    color: var(--kf-texte);
  }
  .texte-bandeau-verifier {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .bandeau-refus {
    display: flex;
    flex-direction: column;
    gap: 4px;
    border: 1.5px solid var(--kf-verif-mot-bord);
    background: var(--kf-verif-mot-fond);
    color: var(--kf-verif-refaire);
  }
  .mot-fiche {
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  /* Paramètres › Options › Étoiles */
  .param-verification {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 0 4px;
    border-top: 1px solid var(--kf-bordure);
  }
  .param-verification p {
    margin: 0;
  }
  .tete-verification {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .tete-verification h3 {
    margin: 0;
    font-size: 16px;
  }
  .tag-nouveau {
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--kf-verif-violet-fond);
    color: var(--kf-verif-violet);
    font-size: 12px;
    font-weight: 800;
  }
  .cases-verification {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .panneau .case-verification {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: 8px 12px;
    border-radius: 12px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .panneau .case-verification.cochee {
    border-color: var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 6%, var(--kf-surface));
  }
  .boite-case {
    flex: none;
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    border-radius: 6px;
    border: 2px solid var(--kf-texte-2);
    background: var(--kf-surface);
  }
  .cochee .boite-case {
    border-color: var(--kf-primaire);
    background: var(--kf-primaire);
    color: var(--kf-sur-primaire);
  }
  .nom-case {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .effet-case {
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .pastille-en-attente {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px;
    border-radius: 99px;
    background: var(--kf-verif-violet-fond);
    color: var(--kf-verif-violet);
    font-size: 13px;
    font-weight: 800;
  }
  .garde-verification:empty {
    display: none;
  }
  .garde-verification {
    padding: 8px 12px;
    border-radius: 10px;
    background: var(--kf-verif-violet-fond);
    color: var(--kf-verif-violet);
    font-weight: 700;
  }
  /* P3-k : envies par jour, une liste pour la famille et une par enfant. */
  .ligne-limite {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 16px;
  }
  .ligne-limite h3,
  .param-limite-envies h4 {
    margin: 0;
    font-size: 16px;
  }
  .param-limite-envies h4 {
    font-size: 14px;
  }
  .limites-enfants {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .enfant-limite {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .panneau .choix-limite {
    flex: 0 1 290px;
    min-width: 0;
    max-width: 100%;
    min-height: 48px;
  }
  .etroit .choix-limite {
    flex: 1 1 200px;
  }
  .en-clair-limite,
  .en-clair-verification {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--kf-verif-clair);
    font-size: 14px;
  }
`,md=1,hd=700;function gd(e){try{return new URL(e).searchParams.get(`v`)}catch{return null}}var _d=gd(import.meta.url),vd=[`pointerdown`,`keydown`,`wheel`,`touchstart`],yd=class extends Ke{static styles=[qn,ld,fd,pd,ud,dd];static properties={_etat:{state:!0},_etatClient:{state:!0},_vue:{state:!0},_bandeau:{state:!0},_notifications:{state:!0},_apercu:{state:!0},_attente:{state:!0},_confirmation:{state:!0},_enfant:{state:!0},_maintenant:{state:!0},_onglet:{state:!0},_glisse:{state:!0},_largeurEtroite:{state:!0},_felicitations:{state:!0},_ecranEnfant:{state:!0}};_numeroFelicitation=0;_minuteriesFelicitations=/* @__PURE__ */ new Map;versionModule=_d;horloge=Ot;_hass;_connexion=null;_client=null;_intervalle=null;_observateurTaille=null;_numeroNotification=0;_minuteriesNotifications=/* @__PURE__ */ new Map;_ecranPartage;_deplacements;_glisser;constructor(){if(super(),Object.prototype.hasOwnProperty.call(this,`hass`)){let e=this.hass;delete this.hass,this._hass=e}this._etat=null,this._etatClient=`arrete`,this._vue=null,this._bandeau=null,this._notifications=[],this._apercu=null,this._attente=null,this._confirmation=null,this._enfant=null,this._maintenant=/* @__PURE__ */ new Date,this._onglet=`en_cours`,this._glisse=null,this._largeurEtroite=!1,this._felicitations=/* @__PURE__ */ new Map,this._ecranEnfant=null,this._ecranPartage=new Qu(()=>this._retourSelecteur(),{setTimeout:(e,t)=>this.horloge.setTimeout(e,t),clearTimeout:e=>this.horloge.clearTimeout(e)},this.delaiEcranPartage()),this._deplacements=new Yu(e=>this._exigerClient().deplacer(e.ticket,e.statut,e.ordre,e.attente,{modeEnfants:e.modeEnfants}),(e,t)=>this._notifierRefus(e,t),()=>this.requestUpdate()),this._glisser=new cd(this,{racine:()=>this.renderRoot,autorisee:(e,t)=>this._zoneAutorisee(e,t),surDebut:(e,t,n)=>{this._glisse={ticketId:e,couloir:t,zonesInterdites:new Set(n),cible:null}},surSurvol:e=>{let t=this._glisse;!t||t.cible?.zoneId===e?.zoneId&&t.cible?.index===e?.index||(this._glisse={...t,cible:e})},surDepot:(e,t)=>this._deposer(e,t),surFin:()=>{this._glisse=null},surClic:e=>this._ouvrirTicket(e)})}vueInitiale(e){return Mi(e.moi,e)}ecritureAutorisee(){return!0}versionAttendue(){}delaiEcranPartage(){return Zu}surClientDemarre(e){}avantArretClient(){}_ouvrirTicket(e){let t=this._etat;t&&t.tickets.has(e)&&(this._apercu=e)}_ouvrirCreation(e){}projetsProposes(){return null}statutsAffiches(){return z}ticketsDesProjets(e,t){return t}avecAValider(){return!0}lienEdition(e,t){return null}surLienEdition(e){}get hass(){return this._hass}set hass(e){let t=this._hass?.language;this._hass=e,e?.language!==t&&this._appliquerLangue(),(e?.connection??null)!==this._connexion&&this.isConnected&&this._demarrerClient()}_appliquerLangue(){if(!this._etat&&Dt()){this.lang=St();return}let e=ht(this._etat?.reglages.langue,this._hass?.language);this.lang=e,Tt(e,!!this._etat)}_arreterLangue;connectedCallback(){super.connectedCallback(),this._appliquerLangue(),this._arreterLangue??=Et(()=>this.requestUpdate()),this._demarrerClient(),this._demarrerRafraichissement();for(let e of vd)this.addEventListener(e,this._surActivite,{passive:!0,capture:!0});typeof ResizeObserver<`u`&&(this._observateurTaille=new ResizeObserver(e=>{let t=e[0]?.contentRect.width??0;t>0&&(this._largeurEtroite=t<700)}),this._observateurTaille.observe(this))}disconnectedCallback(){super.disconnectedCallback(),this._arreterLangue?.(),this._arreterLangue=void 0,this._arreterClient(),this._ecranPartage.oublier(),this._ecranPartage.arreter(),this._fermerNotifications(),this._fermerFelicitations(),this._arreterRafraichissement();for(let e of vd)this.removeEventListener(e,this._surActivite,{capture:!0});this._observateurTaille?.disconnect(),this._observateurTaille=null}_demarrerRafraichissement(){this._intervalle===null&&(this._intervalle=setInterval(()=>{this._maintenant=/* @__PURE__ */ new Date},It))}_arreterRafraichissement(){this._intervalle!==null&&clearInterval(this._intervalle),this._intervalle=null}_surActivite=()=>{this.surActivite()};surActivite(){this._ecranPartage.activite()}_exigerClient(){if(!this._client)throw{code:3,message:w.erreurs.connexionPerdue};return this._client}_arreterClient(){this.avantArretClient(),this._client?.arreter(),this._client=null,this._connexion=null}_demarrerClient(){let e=this._hass?.connection??null;if(e===this._connexion&&this._client||(this._arreterClient(),!e))return;this._connexion=e;let t={surEtat:e=>this._surEtatClient(e),surInstantane:e=>this._surInstantane(e),surChangements:e=>this._surChangements(e),surMoi:e=>this._surMoi(e),surTicket:e=>this._majEtat(vr(this._exigerEtat(),e))};this._client=new gu(e,t,this.horloge),this._client.auNomDe=this._enfant,this._client.demarrer(),this.surClientDemarre(e)}_exigerEtat(){if(!this._etat)throw Error(`état absent`);return this._etat}_surEtatClient(e){this._etatClient=e,(e===`deconnecte`||e===`indisponible`||e===`session_expiree`)&&(this._deplacements.annulerSurcouches(),this._glisser.annuler(),this._attente=null,this._confirmation=null)}_surInstantane(e){let t=this._etat===null,n=gr(e);if(t||this._vue===null){let e=this.vueInitiale(n);this._vue=e.vue,this._bandeau=e.bandeau}this._majEtat(n)}_surChangements(e){this._etat&&this._majEtat(Dr(this._etat,e))}_surMoi(e){this._etat&&this._majEtat(Or(this._etat,e))}_majEtat(e){let t=this._etat;this._etat=e,e.reglages.langue!==t?.reglages.langue&&this._appliquerLangue(),t&&(t.moi.profil!==e.moi.profil||t.moi.membre_id!==e.moi.membre_id)&&(this._bandeau=Mi(e.moi,e).bandeau),e.moi.profil===`ecran`?this._ecranPartage.verifier(e):this._enfant&&this._ecranPartage.oublier();let n=this._glisse;if(n&&t){let r=t.tickets.get(n.ticketId),i=e.tickets.get(n.ticketId);(!i||r&&i.version!==r.version)&&(this._glisser.annuler(),this._glisse=null,this.notifier(T(()=>({titre:w.erreurs.conflitVersion,texte:w.erreurs.glissementAnnule}))))}this._apercu&&!e.tickets.has(this._apercu)&&(this._apercu=null,this.notifier(T(()=>({titre:w.erreurs.introuvable,texte:w.apercu.disparu})))),this._attente&&!e.tickets.has(this._attente.ticket.id)&&(this._attente=null),this._confirmation&&!e.tickets.has(this._confirmation.id)&&(this._confirmation=null),this._ecranEnfant&&!this._ecranEnfantPermis(this._ecranEnfant,e)&&(this._ecranEnfant=null)}_ecranEnfantPermis(e,t){let n=this._acteur(t);if(e.type===`a-valider`||e.type===`envies-parents`)return n.profil===`parent`;if(e.type===`a-verifier`)return n.profil===`parent`&&!this.gesteEnfants(t);if(e.type===`idee`)return e.envie?wi(n,t.reglages):Ci(n,t.reglages);let r=t.membres.get(e.membreId);return!r||r.role!==`enfant`||t.reglages.etoiles_actives===!1?!1:n.profil===`parent`||n.membreId===e.membreId}notifier(e){let t=++this._numeroNotification;return this._notifications=[...this._notifications,{id:t,...e}],this._armerNotification(t),t}informer(e,t){for(let e of this._notifications)e.info&&this._fermerNotification(e.id);let n=typeof e==`string`?{titre:``,texte:e}:T(()=>({titre:``,texte:e()}));return this.notifier({...n,info:!0,action:t})}_armerNotification(e){this._minuteriesNotifications.set(e,this.horloge.setTimeout(()=>this._fermerNotification(e),yu))}_suspendreNotification(e){let t=this._minuteriesNotifications.get(e);t!==void 0&&(this.horloge.clearTimeout(t),this._minuteriesNotifications.delete(e))}_reprendreNotification(e){this._notifications.some(t=>t.id===e)&&!this._minuteriesNotifications.has(e)&&this._armerNotification(e)}_notifierRefus(e,t){this._etat&&this._modeEnfantsActif(this._etat)&&E(t)===`limite_en_cours`?this.notifier({...T(()=>({titre:``,texte:w.enfants.limiteDouce})),doux:!0}):this.notifier(e)}_fermerNotification(e){let t=this._minuteriesNotifications.get(e);t!==void 0&&this.horloge.clearTimeout(t),this._minuteriesNotifications.delete(e),this._notifications=this._notifications.filter(t=>t.id!==e)}_fermerNotifications(){for(let e of this._minuteriesNotifications.values())this.horloge.clearTimeout(e);this._minuteriesNotifications.clear(),this._notifications.length&&(this._notifications=[])}_choisirEnfant(e){this._ecranPartage.choisir(e),this._enfant!==null&&this._enfant!==e&&(this._fermerNotifications(),this._fermerFelicitations()),this._enfant!==e&&(this._ecranEnfant=null),this._enfant=e,this._client&&(this._client.auNomDe=e);let t=this._etat;this._vue=ki(t?ji(t)?.id??null:null),this.surEnfantChoisi()}surEnfantChoisi(){}_retourSelecteur(){this._enfant=null,this._client&&(this._client.auNomDe=null),this._glisser.annuler(),this._glisse=null,this._apercu=null,this._attente=null,this._confirmation=null,this._ecranEnfant=null,this._fermerNotifications(),this._fermerFelicitations()}_modeEnfantsActif(e){return la(this.choixModeEnfants(),e.moi,this._vue,e)}gesteEnfants(e){return this._modeEnfantsActif(e)}_feliciter(e,t,n){let r=this._etat;if(!r)return;let i=++this._numeroFelicitation,a=el(r,t,e)>n,o=r.tickets.get(t)?.verification,s=!a&&o?.etat===`a_verifier`&&o.enfants.includes(e),c=new Map(this._felicitations);c.set(e,{numero:i,etoile:a,...s?{attente:s}:{}}),this._felicitations=c;let l=this._minuteriesFelicitations.get(e);l!==void 0&&this.horloge.clearTimeout(l),this._minuteriesFelicitations.set(e,this.horloge.setTimeout(()=>{if(this._minuteriesFelicitations.delete(e),this._felicitations.get(e)?.numero!==i)return;let t=new Map(this._felicitations);t.delete(e),this._felicitations=t},Ru))}_fermerFelicitations(){for(let e of this._minuteriesFelicitations.values())this.horloge.clearTimeout(e);this._minuteriesFelicitations.clear(),this._felicitations.size&&(this._felicitations=/* @__PURE__ */ new Map)}_ouvrirEcranEnfant(e){let t=this._etat;t&&this._ecranEnfantPermis(e,t)&&(this.avantEcranEnfant(),this._apercu=null,this._ecranEnfant=e)}avantEcranEnfant(){}_revenir(e){let t=this._etat;this._ecranEnfant=e&&t&&this._ecranEnfantPermis(e,t)?e:null}_ouvrirEnvies(e){let t=this._etat;if(!t)return;let n=this._ecranEnfant??void 0,r=this._acteur(t);wi(r,t.reglages)&&r.membreId===e&&wl(t,e).length===0?this._ouvrirEcranEnfant({type:`idee`,envie:!0,retour:n}):this._ouvrirEcranEnfant({type:`envies`,membreId:e,retour:n})}_demanderEnvie(e){if(!this.ecritureAutorisee())return Promise.reject(this._refusLecture());let t=this._exigerEtat();return this._exigerClient().proposerEnvie({envie_proposee_id:e,projet:nl(t,gl)})}surGererEnvies(){}_envoyerIdee(e){return this.ecritureAutorisee()?this._exigerClient().creer({...e}):Promise.reject(this._refusLecture())}_refusLecture(){return{code:`unauthorized`,titre:w.erreurs.refusee,texte:w.carteMurale.apercuLectureSeule}}_envoyerEnvie(e){return this.ecritureAutorisee()?this._exigerClient().proposerEnvie(e):Promise.reject(this._refusLecture())}_ecranPlein(e,t){let n=()=>this._ecranEnfant=null;if(t.type===`a-valider`)return g`<kf-idees-a-valider .ctx=${e} .surRetour=${n}></kf-idees-a-valider>`;if(t.type===`a-verifier`)return g`<kf-coups-a-verifier
        .ctx=${e}
        .ouvert=${t.ticketId??null}
        .surRetour=${n}
      ></kf-coups-a-verifier>`;if(t.type===`envies-parents`)return g`<kf-envies-parents
        .ctx=${e}
        .appel=${(e,t)=>this.ecritureAutorisee()?this._exigerClient().appel(e,t):Promise.reject(this._refusLecture())}
        .informer=${(e,t)=>this.informer(e,t)}
        .surRetour=${n}
        .surGerer=${()=>this.surGererEnvies()}
      ></kf-envies-parents>`;let r=t.type===`etoiles`||t.type===`envies`?t.membreId:e.acteur.membreId,i=r?e.etat.membres.get(r):void 0;return i?t.type===`idee`?g`<kf-idee-enfant
        .ctx=${e}
        .membre=${i}
        .envie=${t.envie}
        .retourVers=${t.retour?.type===`envies`||t.retour?.type===`etoiles`?t.retour.type:`tableau`}
        .envoyerIdee=${e=>this._envoyerIdee(e)}
        .envoyerEnvie=${e=>this._envoyerEnvie(e)}
        .surFermer=${()=>this._revenir(t.retour)}
      ></kf-idee-enfant>`:t.type===`envies`?g`<kf-choix-envie
        .ctx=${e}
        .membre=${i}
        .demander=${e=>this._demanderEnvie(e)}
        .surRetour=${()=>this._revenir(t.retour)}
        .surAutre=${()=>this._ouvrirEcranEnfant({type:`idee`,envie:!0,retour:t})}
      ></kf-choix-envie>`:g`<kf-mes-etoiles
      .ctx=${e}
      .membre=${i}
      .enfants=${e.acteur.profil===`parent`?V(e.etat):[]}
      .surRetour=${n}
      .surChoisir=${e=>this._ouvrirEcranEnfant({type:`etoiles`,membreId:e})}
    ></kf-mes-etoiles>`:y}_prendrePour(e,t){let n=this._etat,r=this._client;if(!n||!r)return;let i=this._acteur(n);if(i.profil===`parent`)this._deplacements.action(e.id,()=>r.assigner(e,[t],e.groupe));else{if(n.moi.profil===`ecran`)this._enfant!==t&&this._choisirEnfant(t);else if(i.membreId!==t)return;ya(i,e,n,t)?this.notifier({...T(()=>({titre:``,texte:w.enfants.limiteDouce})),doux:!0}):this._deplacements.action(e.id,()=>r.prendre(e))}}_etroit(){return this._largeurEtroite}_acteur(e){return si(e.moi,this._enfant)}_actif(e,t){return this._etatClient===`abonne`&&e.protocole===1&&!ci(t)&&this.ecritureAutorisee()}_contexte(e){let t=this._acteur(e);return{etat:{...e,tickets:Xu(e.tickets,this._deplacements.surcouches)},acteur:t,actif:this._actif(e,t),maintenant:this._maintenant,enEnvoi:this._deplacements.enEnvoi,glisse:this._glisse,etroit:this._etroit(),modeEnfants:this.gesteEnfants(e),langueProfil:this._hass?.language,langueSysteme:this._hass?.config?.language,action:e=>this._agir(e)}}_ticketServeur(e){return this._etat?.tickets.get(e)}_apercuRegle(e){return this._exigerClient().apercuRecurrence({recurrence_id:e,nombre:1})}_agir(e){switch(e.type){case`apercu`:this._ouvrirTicket(e.ticketId);return;case`creer`:this._ouvrirCreation(e.statut);return;case`vue`:this._vue=e.vue,this.surVueChoisie();return;case`mot`:this._vue&&={...this._vue,recherche:e.recherche};return;case`onglet-mobile`:this._onglet=e.statut;return;case`choisir-enfant`:this._etat?.moi.profil===`ecran`&&this._choisirEnfant(e.membreId);return;case`mes-etoiles`:this._ouvrirEcranEnfant({type:`etoiles`,membreId:e.membreId});return;case`envies`:this._ouvrirEnvies(e.membreId);return;case`envies-parents`:this._ouvrirEcranEnfant({type:`envies-parents`});return;case`modeles`:return;case`a-verifier`:this._ouvrirEcranEnfant({type:`a-verifier`,...e.ticketId?{ticketId:e.ticketId}:{}});return}if(!this.ecritureAutorisee())return;let t=this._ticketServeur(e.ticketId);if(!t||!this._client)return;let n=this._client,r=e=>{e&&this.apresGeste(t.id,`fait`)};switch(e.type){case`prendre`:this._deplacements.action(t.id,()=>n.prendre(t)).then(r);return;case`rendre`:this._deplacements.action(t.id,()=>n.rendre(t)).then(r);return;case`valider`:this._deplacements.action(t.id,()=>n.valider(t,e.nature)).then(r);return;case`ecarter`:if(e.confirme){this._deplacements.action(t.id,()=>n.ecarter(t));return}this._confirmation=t;return;case`deplacer`:this._demanderDeplacement(t,e.statut,void 0,e.felicitation);return;case`prendre-pour`:this._prendrePour(t,e.membreId);return;case`verifier`:this._verifier(t,e.decision,e.mot);return}}_verifier(e,t,n){let r=this._etat,i=this._client;if(!r||!i||e.verification?.etat!==`a_verifier`||this._acteur(r).profil!==`parent`||this.gesteEnfants(r))return Promise.resolve(!1);let a=e.verification.enfants,o=e.titre,s=e=>e.map(e=>this._etat?.membres.get(e)?.prenom).filter(e=>!!e),c=[];return this._deplacements.action(e.id,async()=>{c=(await i.verifier(e,t,n))?.gagnants??[]}).then(e=>{if(!e)return!1;let n=w.verification;return t===`valider`?this.informer(()=>{let e=s(c);return e.length?n.valide(e,o):n.valideSansGain(o)}):this.informer(()=>n.refuse(o,s(a))),!0})}surVueChoisie(){}filtrable(e){return!1}apresGeste(e,t){}ecranTaches(e,t){let n=this._etroit(),r=Iu(n&&Ai(t,this._acteur(e)));return{etroit:n,statuts:this.statutsAffiches().filter(e=>r.includes(e))}}_demanderDeplacement(e,t,n,r){let i=this._etat,a=i&&this.gesteEnfants(i)?{modeEnfants:!0}:{};if(t===`en_attente`&&e.statut!==`en_attente`)this._attente={ticket:e,statut:t,ordre:n,...a};else if(r&&i){let o=el(i,e.id,r);this._deplacements.deplacer({ticket:e,statut:t,ordre:n,...a}).then(t=>{t&&this._feliciter(r,e.id,o)})}else this._deplacer({ticket:e,statut:t,ordre:n,...a})}_validerAttente(e){let t=this._attente;this._attente=null,t&&this._deplacer({...t,attente:e})}async _deplacer(e){await this._deplacements.deplacer(e)&&this.apresGeste(e.ticket.id,`deplace`)}_confirmerEcart(){let e=this._confirmation;this._confirmation=null;let t=this._client;e&&t&&this._deplacements.action(e.id,()=>t.ecarter(e))}_zoneAutorisee(e,t){let n=this._etat,r=this._ticketServeur(e);if(!n||!r)return!1;let i=this._acteur(n);return this._actif(n,i)?t.statut===r.statut?ui(i,r,r.statut):ui(i,r,t.statut)&&!pi(i,r,t.statut,n):!1}_deposer(e,t){let n=this._etat,r=this._ticketServeur(e);if(!t||!n||!r||!this.ecritureAutorisee())return;let i=Xu(n.tickets,this._deplacements.surcouches),a=t.zone.statut,o,s=t.index;if(t.zone.onglet){if(a!==r.statut){this._demanderDeplacement(r,a,void 0);return}o=this._ticketsColonneAffichee(a).filter(e=>e.id!==r.id),s=o.length}else o=t.zone.cartes.map(e=>i.get(e.id)).filter(e=>e!==void 0&&e.id!==r.id);if(a===r.statut&&o.filter(e=>kr(e,r)<0).length===s)return;let c=$u(o.map(e=>e.ordre),s);this._demanderDeplacement(r,a,c)}_ticketsColonneAffichee(e){let t=this._etat,n=this._vue;return!t||!n?[]:Bi({...t,tickets:Xu(t.tickets,this._deplacements.surcouches)},this.filtrable(t)?tc(n):n,this._maintenant).filter(t=>t.statut===e).sort(kr)}_bandeaux(e,t){let n=this.versionAttendue();return g`${n&&this.versionModule&&n!==this.versionModule?g`<div class="bandeau alerte" role="status">
          ${w.bandeaux.nouvelleVersion}
          <button type="button" class="bouton primaire" @click=${()=>location.reload()}>
            ${w.bandeaux.recharger}
          </button>
        </div>`:y}
    ${e.protocole===1?y:g`<div class="bandeau erreur" role="status">${w.bandeaux.protocole}</div>`}
    ${t.profil===`lecteur`?g`<div class="bandeau" role="status">
          ${e.moi.membre_archive?w.bandeaux.lectureSeuleArchive:w.bandeaux.lectureSeule}
        </div>`:y}
    ${this._bandeau===`sans_membre`&&t.profil===`parent`&&!t.membreId?g`<div class="bandeau" role="status">${w.bandeaux.sansMembre}</div>`:y}`}_vueGlobale(e,t,n,r,i){let{etat:a}=e,o=t.regroupement===`projet`?Hi(n,a):t.regroupement===`personne`?Wi(n,a,{membres:ec(t,a),garderVides:!1,complets:!0}):null;return g`<kf-barre-filtres
        .ctx=${e}
        .vue=${t}
        .compteur=${$i(n.length,a.reglages)}
        .n=${r}
        .total=${i}
      ></kf-barre-filtres>
      <kf-tableau .ctx=${e} .tickets=${n} .couloirs=${o} .statuts=${this.statutsAffiches()}></kf-tableau>`}_contenu(e,t){let n=Ni(e.etat,e.maintenant),r=Bi(e.etat,t,e.maintenant),i=t.type===`personne`?this.ticketsDesProjets(e.etat,n):null,a=e.filtrable?Bi(e.etat,tc(t),e.maintenant):null,o=this.ecranTaches(e.etat,t),s=a?dc(e.etat,t,r,o):0,c=a?dc(e.etat,t,a,o):0,l=a&&i?i.filter(zi(t,e.maintenant)):null;return e.etroit?g`<kf-mobile
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .aPrendre=${i}
        .tickets=${r}
        .onglet=${this._onglet}
        .statuts=${this.statutsAffiches()}
        .projetsProposes=${this.projetsProposes()}
        .avecAValider=${this.avecAValider()}
        .aPrendreFiltres=${l}
        .complets=${a}
        .n=${s}
        .total=${c}
      ></kf-mobile>`:t.type===`projet`?g`<kf-vue-projet
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .tickets=${r}
        .statuts=${this.statutsAffiches()}
        .projetsProposes=${this.projetsProposes()}
        .complets=${a}
        .n=${s}
        .total=${c}
      ></kf-vue-projet>`:t.type===`personne`?g`<kf-vue-personne
        .ctx=${e}
        .vue=${t}
        .visibles=${n}
        .aPrendre=${i}
        .tickets=${r}
        .statuts=${this.statutsAffiches()}
        .projetsProposes=${this.projetsProposes()}
        .avecAValider=${this.avecAValider()}
        .aPrendreFiltres=${l}
        .n=${s}
        .total=${c}
      ></kf-vue-personne>`:this._vueGlobale(e,t,r,s,c)}_dialoguesCommuns(e){let t=this._apercu?e.etat.tickets.get(this._apercu):void 0;return g`${t?g`<kf-apercu
          .ctx=${e}
          .ticket=${t}
          .lireRegle=${e=>this._apercuRegle(e)}
          .lienEdition=${this.lienEdition(t,e)}
          .surLienEdition=${e=>this.surLienEdition(e)}
          .surFermer=${()=>this._apercu=null}
        ></kf-apercu>`:y}
    ${this._attente?g`<kf-dialogue-attente
          .ticket=${this._attente.ticket}
          .aujourdhui=${zt(this._maintenant)}
          .surValider=${e=>this._validerAttente(e)}
          .surAnnuler=${()=>this._attente=null}
        ></kf-dialogue-attente>`:y}
    ${this._confirmation?g`<kf-confirmation
          .titreTicket=${this._confirmation.titre}
          .surConfirmer=${()=>this._confirmerEcart()}
          .surAnnuler=${()=>this._confirmation=null}
        ></kf-confirmation>`:y}`}_notificationsHtml(){return g`<kf-notifications
      .notifications=${this._notifications}
      .surFermer=${e=>this._fermerNotification(e)}
      .surSuspendre=${e=>this._suspendreNotification(e)}
      .surReprendre=${e=>this._reprendreNotification(e)}
    ></kf-notifications>`}},bd=[`en_cours`,`a_faire`,`en_attente`];function xd(e,t,n){let r=ma(e,t);return bd.filter(e=>n.includes(e)).flatMap(e=>r.filter(t=>t.statut===e))}D(`kf-vue-un-enfant`,class extends k{static properties={ctx:{attribute:!1},tickets:{attribute:!1},membreId:{attribute:!1},felicitations:{attribute:!1},statuts:{attribute:!1},aide:{type:Boolean}};constructor(){super(),this.tickets=[],this.felicitations=/* @__PURE__ */ new Map,this.statuts=z,this.aide=!1}_tete(){let{ctx:e}=this,t=e.etat.membres.get(this.membreId);if(!t)return y;let n=tl(e.acteur,e.etat,t.id);return g`<div class="tete-un-enfant">
      <kf-avatar .membre=${t} .taille=${72}></kf-avatar>
      <h2 class="prenom-un-enfant">${t.prenom}</h2>
      ${n?g`<button
            type="button"
            class="pastille-etoiles"
            data-membre=${t.id}
            aria-label=${w.enfants.etoiles.pastille(Y(n))}
            @click=${()=>e.action({type:`mes-etoiles`,membreId:t.id})}
          >
            ${H(28)}${Y(n)}
          </button>`:y}
      ${n?wu(Es(e.etat.tickets.values(),t.id),22):y}
      <kf-felicitation .felicitation=${this.felicitations.get(t.id)??null}></kf-felicitation>
    </div>`}_jauge(){let{ctx:e}=this,t=qi(e.etat,this.membreId);if(!t)return y;let n=j(e.etat.membres.get(this.membreId)?.couleur),r=w.enfants;return g`<span class="jauge ${t.atteint?`pleine`:``}" role="img" aria-label=${r.jauge(t.n,t.limite)}>
      ${Array.from({length:t.limite},(e,r)=>g`<span
            class="case-jauge"
            style=${A({borderColor:n,background:r<t.n?n:`var(--kf-surface)`})}
          ></span>`)}<span class="jauge-texte">${r.jaugeCourte(t.n,t.limite)}</span>
    </span>`}_fini(e){let t=this.ctx.etat.projets.get(e.projet),n=M(e.picto),r=n===`emoji`?e.picto:n===`mdi`&&e.picto?g`<kf-icone .icone=${e.picto} .repli=${`•`}></kf-icone>`:t?g`<kf-icone .icone=${t.icone} .repli=${`•`}></kf-icone>`:`•`,i=Su(e,this.ctx.etat)===`etoile`,a=Ds(e,this.membreId);return g`<span class="fini-un-enfant" data-ticket=${e.id}>
      <span class="picto-fini" role="img" title=${e.titre} aria-label=${`${w.unEnfant.fini} ${e.titre}`}
        >${r}</span
      >${a?g`<span class="coin-etoile attente" role="img" aria-label=${w.enfants.verification.etoileAttente}
            >${Ea(16)}</span
          >`:i?g`<span class="coin-etoile" role="img" aria-label=${w.enfants.reperes.etoile}>${H(16)}</span>`:y}
    </span>`}_mesTaches(){let{ctx:e}=this,t=w.unEnfant,n=xd(this.tickets,this.membreId,this.statuts),r=ma(this.tickets,this.membreId),i=this.statuts.includes(`fait`)?r.filter(e=>e.statut===`fait`):[],a=this.statuts.includes(`idee`)?r.filter(e=>e.statut===`idee`).length:0;return g`<section
      class="mes-taches-un-enfant"
      aria-labelledby="kf-titre-mes-taches-un-enfant"
      style=${A({background:`color-mix(in srgb, ${j(e.etat.membres.get(this.membreId)?.couleur)} 10%, var(--kf-surface))`})}
    >
      <div class="tete-mes-taches">
        <h3 id="kf-titre-mes-taches-un-enfant">${t.mesTaches}</h3>
        ${this._jauge()}
      </div>
      ${n.length===0?g`<span class="rien-a-faire-un-enfant">${t.vide}</span>`:g`<div class="lignes-un-enfant">
            ${X(n,e=>e.id,t=>g`<kf-carte-enfant .ctx=${e} .ticket=${t} .membreCouloir=${this.membreId} .ligne=${!0}></kf-carte-enfant>`)}
          </div>`}
      ${i.length||a?g`<div class="pied-mes-taches">
            ${i.length?g`<span class="titre-fini">${t.fini}</span>${X(i,e=>e.id,e=>this._fini(e))}`:y}
            <span class="espace"></span>
            ${a?g`<span class="idees-attente">${t.ideesAttendent(a)}</span>`:y}
          </div>`:y}
    </section>`}_aPrendre(){let{ctx:e}=this,t=w.enfants.prendre,n=_a(e.etat,this.tickets).filter(e=>this.statuts.includes(e.statut));return g`<section class="a-prendre-enfants a-prendre-un-enfant" aria-labelledby="kf-titre-a-prendre-un-enfant">
      <h3 id="kf-titre-a-prendre-un-enfant">${t.titre}</h3>
      ${n.length===0?g`<span class="tout-est-pris">${t.vide}</span>`:g`<div class="liste-a-prendre-un-enfant">
            ${X(n,e=>e.id,t=>g`<kf-carte-enfant
                  .ctx=${e}
                  .ticket=${t}
                  .prendre=${!0}
                  .preneurUnique=${this.membreId}
                ></kf-carte-enfant>`)}
          </div>`}
    </section>`}render(){return this.ctx.etat.membres.get(this.membreId)?g`<div class="un-enfant">
      ${this._tete()}
      <div class="blocs-un-enfant ${this.ctx.etroit?`empile`:``}">${this._mesTaches()}${this._aPrendre()}</div>
      ${this.aide?g`<p class="aide-un-enfant">${w.unEnfant.aide}</p>`:y}
    </div>`:y}});var Sd=o`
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
`,Cd=[`depart`,`globale`,`projet`,`personne`],wd=[`aucun`,`projet`,`personne`],Td=[`auto`,`oui`,`non`],Ed=[`un_enfant`,`couloirs`],Dd=[`confortable`,`compacte`],Od=/^[a-z0-9_-]{1,64}$/,kd=Object.freeze({titre:`Kanban`,vue:`depart`,projets:null,membres:null,groupe:null,regroupement:`aucun`,colonnes:[...z],mode_enfants:`auto`,disposition_enfants:`un_enfant`,taille:`confortable`,retour_auto:2,vue_enregistree:null}),Ad=Object.freeze({titre:`Kanban`,vue:`depart`,mode_enfants:`auto`,taille:`confortable`,retour_auto:2}),jd=[`type`,`grid_options`,`layout_options`,`view_layout`,`visibility`],Md=[`titre`,`vue`,`projets`,`membres`,`groupe`,`regroupement`,`colonnes`,`mode_enfants`,`disposition_enfants`,`taille`,`retour_auto`,`vue_enregistree`],Nd=`Kanban familial : `,Pd=(e,t)=>e.length<2?e.join(``):`${e.slice(0,-1).join(`, `)} ${t} ${e[e.length-1]}`,Fd={fr:{prefixe:Nd,ou:e=>Pd(e,`ou`),choix:(e,t)=>`« ${e} » doit valoir ${t}.`,identifiant:(e,t)=>`« ${e} » : identifiant invalide « ${t} » (lettres minuscules, chiffres, _ et -).`,liste:(e,t)=>`« ${e} » est une liste de 1 à ${t} identifiants.`,colonnes:e=>`« colonnes » doit lister au moins une colonne parmi ${e}, sans doublon.`,objet:`la configuration de la carte doit être un objet.`,titre:e=>`« titre » est un texte de ${e} caractères au plus.`,retour:(e,t)=>`« retour_auto » est un nombre entier de minutes, de ${e} à ${t}.`,vueEnregistree:e=>`« vue_enregistree » est un texte de 1 à ${e} caractères.`},en:{prefixe:`Family Kanban: `,ou:e=>Pd(e,`or`),choix:(e,t)=>`“${e}” must be ${t}.`,identifiant:(e,t)=>`“${e}”: invalid identifier “${t}” (lowercase letters, digits, _ and -).`,liste:(e,t)=>`“${e}” is a list of 1 to ${t} identifiers.`,colonnes:e=>`“colonnes” must list at least one column among ${e}, with no duplicates.`,objet:`the card configuration must be an object.`,titre:e=>`“titre” is a text of at most ${e} characters.`,retour:(e,t)=>`“retour_auto” is a whole number of minutes, from ${e} to ${t}.`,vueEnregistree:e=>`“vue_enregistree” is a text of 1 to ${e} characters.`}};function Z(){return Fd[gt()]}function Q(e){return Error(Z().prefixe+e)}function Id(e){return Z().ou(e)}function Ld(e){return typeof e==`object`&&!!e&&!Array.isArray(e)}function Rd(e,t,n,r){let i=e[t];if(i===void 0)return r;if(typeof i!=`string`||!n.includes(i))throw Q(Z().choix(t,Id(n)));return i}function zd(e,t){if(typeof t!=`string`||!Od.test(t)){let n=typeof t==`string`?t:JSON.stringify(t);throw Q(Z().identifiant(e,n))}return t}function Bd(e,t){let n=e[t];if(n==null)return null;if(!Array.isArray(n)||n.length===0||n.length>50)throw Q(Z().liste(t,50));let r=n.map(e=>zd(t,e));return[...new Set(r)]}function Vd(e){let t=e.colonnes;if(t===void 0)return[...z];let n=Z().colonnes(z.join(`, `));if(!Array.isArray(t)||t.length===0)throw Q(n);let r=/* @__PURE__ */ new Set;for(let e of t){if(typeof e!=`string`||!z.includes(e)||r.has(e))throw Q(n);r.add(e)}return z.filter(e=>r.has(e))}function Hd(e){if(!Ld(e))throw Q(Z().objet);let t=e,n=kd.titre;if(t.titre!==void 0){if(typeof t.titre!=`string`||[...t.titre].length>60)throw Q(Z().titre(60));n=t.titre}let r=null;t.groupe!==void 0&&t.groupe!==null&&(r=zd(`groupe`,t.groupe));let i=kd.retour_auto;if(t.retour_auto!==void 0){let e=t.retour_auto;if(typeof e!=`number`||!Number.isInteger(e)||e<1||e>30)throw Q(Z().retour(1,30));i=e}let a=null;if(t.vue_enregistree!==void 0&&t.vue_enregistree!==null){let e=t.vue_enregistree;if(typeof e!=`string`||e.trim().length===0||[...e].length>40)throw Q(Z().vueEnregistree(40));a=e}return{titre:n,vue:Rd(t,`vue`,Cd,kd.vue),projets:Bd(t,`projets`),membres:Bd(t,`membres`),groupe:r,regroupement:Rd(t,`regroupement`,wd,kd.regroupement),colonnes:Vd(t),mode_enfants:Rd(t,`mode_enfants`,Td,kd.mode_enfants),disposition_enfants:Rd(t,`disposition_enfants`,Ed,kd.disposition_enfants),taille:Rd(t,`taille`,Dd,kd.taille),retour_auto:i,vue_enregistree:a}}function Ud(e){if(!Ld(e))return[];let t=/* @__PURE__ */ new Set([...Md,...jd]);return Object.keys(e).filter(e=>!t.has(e))}function Wd(e){return e.mode_enfants===`oui`?`allume`:e.mode_enfants===`non`?`eteint`:`auto`}var Gd=class{_delaiMs;surExpiration;horloge;maintenant;_derniere=null;_minuterie=null;constructor(e,t,n=Ot,r=()=>Date.now()){this._delaiMs=e,this.surExpiration=t,this.horloge=n,this.maintenant=r}get delaiMs(){return this._delaiMs}get armee(){return this._minuterie!==null}activite(){this._derniere=this.maintenant(),this._minuterie===null&&this._armer(this._delaiMs)}verifier(){this._derniere!==null&&this.maintenant()-this._derniere>=this._delaiMs&&this._expirer()}arreter(){this._derniere=null,this._annuler()}changerDelai(e){if(e===this._delaiMs||(this._delaiMs=e,this._derniere===null))return;this._annuler();let t=this._derniere+e-this.maintenant();t>0?this._armer(t):this._expirer()}_armer(e){this._minuterie=this.horloge.setTimeout(()=>this._echeance(),e)}_echeance(){if(this._minuterie=null,this._derniere===null)return;let e=this._derniere+this._delaiMs-this.maintenant();e>0?this._armer(e):this._expirer()}_expirer(){this._annuler(),this._derniere=null,this.surExpiration()}_annuler(){this._minuterie!==null&&(this.horloge.clearTimeout(this._minuterie),this._minuterie=null)}},Kd=`/kanban-familial`;function qd(e){return`${Kd}/ticket/${encodeURIComponent(e)}/modifier`}function Jd(e,t={}){let n=t.remplacer??!1;try{n?history.replaceState(history.state,``,e):history.pushState(null,``,e)}catch{}window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:n},bubbles:!0,composed:!0}))}function Yd(e,t){if(!e.projets)return null;let n=e.projets.filter(e=>{let n=t.projets.get(e);return n!==void 0&&!n.archive});return n.length?n:null}function Xd(e,t){if(!e.membres)return null;let n=e.membres.filter(e=>{let n=t.membres.get(e);return n!==void 0&&!n.archive});return n.length?n:null}function Zd(e,t){if(!e.groupe)return null;let n=t.groupes.get(e.groupe);return n&&!n.archive?n.id:null}function Qd(e,t,n){let r=Yd(e,n);switch(e.vue){case`globale`:return{...Ei(),projets:r,regroupement:e.regroupement};case`projet`:return Di(r?.[0]??ea(n)[0]?.id??null);case`personne`:{let i=Zd(e,n),a=Xd(e,n),o;return o=i?ki(i):a?{...ki(null),membres:a}:(t.profil===`parent`||t.profil===`enfant`)&&t.membre_id?Oi(t.membre_id):ki(ji(n)?.id??ra(n)[0]?.id??null),{...o,projets:r}}default:return{...Mi(t,n).vue,projets:r}}}function $d(e,t){let n=(e,t)=>{let n=e.get(t);return n===void 0||!!n.archive};return(e.projets??[]).some(e=>n(t.projets,e))||(e.membres??[]).some(e=>n(t.membres,e))||e.groupe!==null&&n(t.groupes,e.groupe)}function ef(){let e=globalThis.IntersectionObserver;return{document,...typeof e==`function`?{IntersectionObserver:e}:{}}}var tf=class{hote;surChangement;environnement;_pageVisible=!0;_aLEcran=!0;_visible=!0;_observateur=null;_env=null;_demarree=!1;constructor(e,t,n=ef){this.hote=e,this.surChangement=t,this.environnement=n}get visible(){return this._visible}demarrer(){if(this._demarree)return;this._demarree=!0;let e=this.environnement();this._env=e,this._pageVisible=e.document.visibilityState!==`hidden`,this._aLEcran=!0,e.document.addEventListener(`visibilitychange`,this._surPage),e.IntersectionObserver&&(this._observateur=new e.IntersectionObserver(this._surIntersection,{threshold:0}),this._observateur.observe(this.hote)),this._visible=!0,this._calculer()}arreter(){this._demarree&&(this._demarree=!1,this._env?.document.removeEventListener(`visibilitychange`,this._surPage),this._env=null,this._observateur?.disconnect(),this._observateur=null,this._pageVisible=!0,this._aLEcran=!0,this._visible=!0)}_surPage=()=>{this._pageVisible=this._env?.document.visibilityState!==`hidden`,this._calculer()};_surIntersection=e=>{let t=e[e.length-1];t&&(this._aLEcran=t.isIntersecting,this._calculer())};_calculer(){let e=this._pageVisible&&this._aLEcran;e!==this._visible&&(this._visible=e,this.surChangement(e))}},nf=6e4,rf=[`vue`,`projets`,`membres`,`groupe`,`regroupement`];function af(e,t){return rf.some(n=>JSON.stringify(e[n])!==JSON.stringify(t[n]))}var of=`(max-width: 699px)`;function sf(){return typeof matchMedia==`function`?matchMedia(of).matches:typeof innerWidth==`number`&&innerWidth>0&&innerWidth<700}D(`kf-carte-murale`,class extends yd{static styles=[qn,ld,pd,ud,Sd];static properties={preview:{type:Boolean},_config:{state:!0}};inactivite;visibilite;_requeteEtroite=null;_surRotation=()=>this.requestUpdate();constructor(){super(),this.preview=!1,this._config=Hd({}),this.inactivite=new Gd(this._config.retour_auto*nf,()=>this._retourAuto(),{setTimeout:(e,t)=>this.horloge.setTimeout(e,t),clearTimeout:e=>this.horloge.clearTimeout(e)}),this.visibilite=new tf(this,e=>this._surVisibilite(e))}setConfig(e){let t=Hd(e),n=this._config;this._config=t,this.inactivite.changerDelai(t.retour_auto*nf);let r=this._etat;r&&af(n,t)&&(this._vue=Qd(t,r.moi,r))}get hass(){return super.hass}set hass(e){let t=this.versionAttendue();super.hass=e,this.versionAttendue()!==t&&this.requestUpdate()}get config(){return this._config}choixModeEnfants(){return Wd(this._config)}vueInitiale(e){return{vue:Qd(this._config,e.moi,e),bandeau:Mi(e.moi,e).bandeau}}ecritureAutorisee(){return!this.preview}delaiEcranPartage(){return null}surActivite(){this.preview||this.inactivite.activite()}versionAttendue(){return this._hass?.panels?.[`kanban-familial`]?.config?.version??void 0}statutsAffiches(){return this._config.colonnes}projetsProposes(){return this._etat?Yd(this._config,this._etat):null}ticketsDesProjets(e,t){let n=Yd(this._config,e);return n?t.filter(e=>n.includes(e.projet)):t}avecAValider(){return!1}surVueChoisie(){let e=this._etat;if(!e||!this._vue||this._vue.projets!==null)return;let t=Yd(this._config,e);t&&(this._vue={...this._vue,projets:t})}lienEdition(e,t){return!bi(t.acteur)||this._modeEnfantsActif(t.etat)?null:qd(e.id)}surLienEdition(e){this._apercu=null,Jd(e)}surEnfantChoisi(){let e=this._etat;e&&(this._vue=Qd(this._config,e.moi,e))}gesteEnfants(){return!0}_contexte(e){return{...super._contexte(e),sansCreation:!0}}connectedCallback(){super.connectedCallback(),this.visibilite.demarrer()}disconnectedCallback(){super.disconnectedCallback(),this.visibilite.arreter(),this.inactivite.arreter(),this._suivreLargeur(!1),this.removeAttribute(`data-cachee`)}_surVisibilite(e){e?(this.removeAttribute(`data-cachee`),this._maintenant=/* @__PURE__ */ new Date,this._demarrerRafraichissement(),this.inactivite.verifier()):(this.setAttribute(`data-cachee`,``),this._arreterRafraichissement())}_retourAuto(){this.preview||(this._ecranPartage.enfantChoisi===null?this._retourSelecteur():this._ecranPartage.oublier(),this.revenirALaVue())}revenirALaVue(){let e=this._etat;e&&(this._vue=Qd(this._config,e.moi,e)),this._onglet=`en_cours`;for(let e of this.renderRoot.querySelectorAll(`kf-vue-enfants`))e._pauseDepliee=!1;this._remonter(),this.updateComplete.then(()=>this._remonter())}_remonter(){for(let e of this.renderRoot.querySelectorAll(`[data-defile]`))e.scrollTop=0,e.scrollLeft=0}willUpdate(e){super.willUpdate(e),e.has(`preview`)&&this.preview&&this.inactivite.arreter()}updated(e){super.updated(e),P(this.renderRoot.querySelector(`dialog.ecran-plein-carte`)),this._suivreLargeur(this.isConnected&&this._ecranEnfant!==null)}_suivreLargeur(e){e&&!this._requeteEtroite&&typeof matchMedia==`function`?(this._requeteEtroite=matchMedia(of),this._requeteEtroite.addEventListener(`change`,this._surRotation)):!e&&this._requeteEtroite&&(this._requeteEtroite.removeEventListener(`change`,this._surRotation),this._requeteEtroite=null)}_ticketsEnfants(e){return this.ticketsDesProjets(e.etat,Ni(e.etat,e.maintenant))}_dialoguePlein(e){let t=this._ecranEnfant;if(!t)return y;let n=sf();return g`<dialog class="ecran-plein-carte" aria-label=${w.enfants.titre} @cancel=${e=>{e.preventDefault(),this._ecranEnfant=null}}>
      <div class="panneau mode-enfants ${n?`etroit`:``} ${this._config.taille===`compacte`?`compacte`:``}">
        ${this._ecranPlein({...e,etroit:n},t)}
      </div>
    </dialog>`}_bandeauxCarte(e,t){return g`${this.preview?g`<div class="bandeau apercu-editeur" role="status">${w.carteMurale.apercuLectureSeule}</div>`:y}
    ${e&&t&&$d(this._config,e)?g`<div class="bandeau alerte" role="status">${w.carteMurale.referencesIntrouvables}</div>`:y}`}render(){let e=this._config,t=this._etroit(),n=this._etat,r=e.titre||w.carteMurale.titre,i=[`panneau`,`carte-murale`,t?`etroit`:``,this._etatClient===`abonne`?``:`hors-ligne`,e.taille===`compacte`?`compacte`:``];if(!n){let n=this._etatClient===`indisponible`?w.etat.nonCharge:this._etatClient===`session_expiree`?w.etat.sessionExpiree:w.etat.chargement;return g`<ha-card role="region" aria-label=${r}>
        <div class=${i.join(` `)}>
          <kf-entete .titre=${e.titre} .menuHA=${!1} .etroit=${t} .etatClient=${this._etatClient}></kf-entete>
          ${this._bandeauxCarte(null,!1)}
          <p class="message-central" role="status">${n}</p>
          ${this._notificationsHtml()}
        </div>
      </ha-card>`}let a=this._contexte(n),o=a.acteur,s=o.profil===`parent`,c=n.moi.profil===`ecran`,l=this._enfant?n.membres.get(this._enfant)??null:null,u=c&&![...n.membres.values()].some(e=>e.role===`enfant`&&!e.archive),d=c&&!this._enfant&&!u,f=u&&!this._enfant?Ei():this._vue??Ei(),p=this._modeEnfantsActif(n)&&!u,m=p&&!d&&e.disposition_enfants===`un_enfant`&&o.profil===`enfant`?o.membreId:null,ee=p&&!d&&o.profil===`enfant`&&Ci(o,n.reglages)?`simplifie`:``;return p&&i.push(`mode-enfants`),g`<ha-card role="region" aria-label=${r}>
      <div class=${i.join(` `)}>
        <kf-entete
          .titre=${e.titre}
          .menuHA=${!1}
          .lienPanneau=${s}
          .surLienPanneau=${()=>Jd(Kd)}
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
          .creation=${ee}
          .parametres=${!1}
          .surCreer=${()=>this._ouvrirEcranEnfant({type:`idee`,envie:!1})}
          .aValider=${0}
          .aVerifier=${0}
        ></kf-entete>
        ${this._bandeaux(n,o)} ${this._bandeauxCarte(n,s)}
        <div class="contenu" data-defile>
          ${d?g`<kf-qui-es-tu
                .etat=${n}
                .tickets=${this.ticketsDesProjets(n,[...n.tickets.values()])}
                .enfants=${p}
                .etroit=${t}
                .surChoisir=${e=>this._choisirEnfant(e)}
              ></kf-qui-es-tu>`:m?g`<kf-vue-un-enfant
                  .ctx=${a}
                  .tickets=${this._ticketsEnfants(a)}
                  .membreId=${m}
                  .felicitations=${this._felicitations}
                  .statuts=${e.colonnes}
                  .aide=${c&&e.taille===`confortable`}
                ></kf-vue-un-enfant>`:p?g`<kf-vue-enfants
                    .ctx=${a}
                    .tickets=${this._ticketsEnfants(a)}
                    .enfants=${fa(n,f)}
                    .choisi=${o.profil===`enfant`?o.membreId:null}
                    .ecranPartage=${c}
                    .felicitations=${this._felicitations}
                    .statuts=${e.colonnes}
                    .minutesRetour=${e.retour_auto}
                  ></kf-vue-enfants>`:g`${u?g`<div class="bandeau alerte" role="status">${w.ecran.aucunEnfant}</div>`:y}
                  ${this._contenu(a,f)}`}
        </div>
        ${d?y:this._dialoguesCommuns(a)} ${d?y:this._dialoguePlein(a)}
        ${this._notificationsHtml()}
        <div data-fantome></div>
      </div>
    </ha-card>`}});var cf=`kanban-familial-card-editor`,lf=/* @__PURE__ */ new Set([`vue`,`projets`,`membres`,`groupe`,`regroupement`]),$=()=>w.editeurCarte;function uf(){try{return typeof localStorage>`u`?null:localStorage}catch{return null}}function df(e){let t=(e??[]).filter(e=>Od.test(e));return t.length?t:null}D(cf,class extends Ke{static properties={_brute:{state:!0},_listes:{state:!0},_vues:{state:!0},_retourInvalide:{state:!0}};static styles=o`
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
  `;_config=Hd({});_hass;_reglageLangue;_instantaneLu=!1;_arreterLangue;_connexion=null;constructor(){super(),this._brute={},this._listes=`attente`,this._vues=null,this._retourInvalide=!1}get config(){return this._config}setConfig(e){let t=Hd(e);this._config=t,this._brute={...e},this._retourInvalide=!1}get hass(){return this._hass}set hass(e){let t=this._hass?.language;this._hass=e,e?.language!==t&&this._appliquerLangue();let n=e?.connection??null;n&&n!==this._connexion&&(this._connexion=n,this._lire(n))}async _lire(e){this._listes=`attente`,this._instantaneLu=!1;try{let t=await e.sendMessagePromise({type:`kanban_familial/tableau`});if(e!==this._connexion)return;this._reglageLangue=t?.reglages?.langue,this._instantaneLu=!0,this._appliquerLangue(),this._listes={projets:(t?.projets??[]).filter(e=>!e.archive),membres:(t?.membres??[]).filter(e=>!e.archive),groupes:(t?.groupes??[]).filter(e=>!e.archive)}}catch{e===this._connexion&&(this._listes=`injoignable`)}let t=await new kc(e,uf()).charger();e===this._connexion&&(this._vues=t)}_appliquerLangue(){if(!this._instantaneLu&&Dt()){this.lang=St();return}let e=ht(this._reglageLangue,this._hass?.language);this.lang=e,Tt(e,this._instantaneLu)}connectedCallback(){super.connectedCallback(),this._arreterLangue??=Et(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this._arreterLangue?.(),this._arreterLangue=void 0}_changer(e){let t={...this._brute},n=`vue_enregistree`in e,r=Object.entries(e);!n&&r.some(([e])=>lf.has(e))&&r.push([`vue_enregistree`,null]);for(let[e,n]of r){let r=kd[e],i=e in Ad;n===null||!i&&JSON.stringify(n)===JSON.stringify(r)?delete t[e]:t[e]=n}this._config=Hd(t),this._brute=t,this.dispatchEvent(new CustomEvent(`config-changed`,{detail:{config:{...t}},bubbles:!0,composed:!0}))}_choisirVueEnregistree(e){let t=(this._vues??[]).find(t=>t.id===e);if(!t)return;let n=t.groupe&&Od.test(t.groupe)?t.groupe:null;this._changer({vue:t.type,projets:df(t.projets),membres:df(t.membres),groupe:n,regroupement:t.regroupement,vue_enregistree:[...t.nom].slice(0,40).join(``).trim()||null})}_basculer(e,t,n,r){let i=new Set(this._config[e]??[]);n?i.add(t):i.delete(t);let a=r.filter(e=>i.has(e));this._changer({[e]:a.length?a:null})}_basculerColonne(e,t){let n=new Set(this._config.colonnes);e.target.checked?n.add(t):n.delete(t),n.size!==0&&this._changer({colonnes:z.filter(e=>n.has(e))})}_garderDerniere(e,t){this._config.colonnes.length===1&&this._config.colonnes[0]===t&&e.preventDefault()}_changerRetour(e){let t=e.target,n=Number(t.value);t.value.trim()===``||!Number.isInteger(n)||n<1||n>30?this._retourInvalide=!0:(this._retourInvalide=!1,this._changer({retour_auto:n}))}_radios(e,t,n,r,i,a={}){return g`<div class="choix">
      ${t.map(t=>g`<label class="case">
          <input
            type="radio"
            name=${e}
            value=${t}
            .checked=${t===r}
            aria-describedby=${a[t]??y}
            @change=${()=>i(t)}
          />${n[t]}
        </label>`)}
    </div>`}_cases(e,t){let n=this._config[e]??[],r=n.filter(e=>!t.some(t=>t.id===e)),i=[...t,...r.map(e=>({id:e,nom:e,introuvable:!0}))],a=i.map(e=>e.id);return g`<div class="choix">
      ${i.map(t=>g`<label class="case">
          <input
            type="checkbox"
            name=${e}
            value=${t.id}
            .checked=${n.includes(t.id)}
            @change=${n=>this._basculer(e,t.id,n.target.checked,a)}
          />${t.nom}${`introuvable`in t?g` <span class="introuvable">${$().introuvable}</span>`:y}
        </label>`)}
    </div>`}_affichage(){let e=this._config;return g`<fieldset>
      <legend>${$().rubriques.affichage}</legend>
      <div class="champ">
        <label for="kf-ed-titre">${$().titreCarte}</label>
        <input
          id="kf-ed-titre"
          type="text"
          maxlength=${60}
          .value=${e.titre}
          aria-describedby="kf-ed-titre-aide"
          @input=${e=>this._changer({titre:e.target.value})}
        />
        <span id="kf-ed-titre-aide" class="aide">${$().titreAide}</span>
      </div>
      <fieldset>
        <legend>${$().taille}</legend>
        ${this._radios(`taille`,Dd,$().tailles,e.taille,e=>this._changer({taille:e}))}
      </fieldset>
    </fieldset>`}_vueDepart(){let e=this._config,t=this._vues;return g`<fieldset>
      <legend>${$().rubriques.vue}</legend>
      ${this._radios(`vue`,Cd,$().vues,e.vue,e=>this._changer({vue:e}),{depart:`kf-ed-vue-aide`})}
      <span id="kf-ed-vue-aide" class="aide">${$().departAide}</span>
      <div class="champ">
        <label for="kf-ed-vue-enregistree">${$().vueEnregistree}</label>
        ${t&&t.length?g`<select
              id="kf-ed-vue-enregistree"
              aria-describedby=${e.vue_enregistree?`kf-ed-copiee`:y}
              @change=${e=>{let t=e.target,n=t.value;t.value=``,this._choisirVueEnregistree(n)}}
            >
              <option value="" selected>${$().choisirVue}</option>
              ${t.map(e=>g`<option value=${e.id}>${e.nom}</option>`)}
            </select>`:g`<select id="kf-ed-vue-enregistree" disabled aria-describedby="kf-ed-aucune-vue">
                <option>${$().choisirVue}</option>
              </select>
              <span id="kf-ed-aucune-vue" class="aide">${$().aucuneVue}</span>`}
        ${e.vue_enregistree?g`<span id="kf-ed-copiee" class="aide">${$().copiee(e.vue_enregistree)}</span>`:y}
      </div>
    </fieldset>`}_filtres(e){let t=this._config,n=(e?.projets??[]).map(e=>({id:e.id,nom:e.nom})),r=(e?.membres??[]).map(e=>({id:e.id,nom:e.prenom})),i=e?.groupes??[],a=t.groupe!==null&&!i.some(e=>e.id===t.groupe);return g`<fieldset>
      <legend>${$().rubriques.filtres}</legend>
      <fieldset aria-describedby="kf-ed-projets-aide">
        <legend>${$().projets}</legend>
        ${this._cases(`projets`,n)}
        <span id="kf-ed-projets-aide" class="aide">${$().projetsAide}</span>
      </fieldset>
      ${t.vue===`personne`?g`<fieldset aria-describedby="kf-ed-personnes-aide">
              <legend>${$().personnes}</legend>
              ${this._cases(`membres`,r)}
              <span id="kf-ed-personnes-aide" class="aide">${$().personnesAide}</span>
            </fieldset>
            <div class="champ">
              <label for="kf-ed-groupe">${$().groupe}</label>
              <select
                id="kf-ed-groupe"
                @change=${e=>this._changer({groupe:e.target.value||null})}
              >
                <option value="" ?selected=${t.groupe===null}>${$().aucunGroupe}</option>
                ${i.map(e=>g`<option value=${e.id} ?selected=${e.id===t.groupe}>${e.nom}</option>`)}
                ${a?g`<option value=${t.groupe} selected>${t.groupe} ${$().introuvable}</option>`:y}
              </select>
            </div>`:y}
      ${t.vue===`globale`?g`<fieldset>
            <legend>${$().regroupement}</legend>
            ${this._radios(`regroupement`,wd,$().regroupements,t.regroupement,e=>this._changer({regroupement:e}))}
          </fieldset>`:y}
    </fieldset>`}_colonnes(){let e=this._config,t=e.colonnes.length===1?e.colonnes[0]:null;return g`<fieldset aria-describedby="kf-ed-colonnes-aide">
      <legend>${$().rubriques.colonnes}</legend>
      <div class="choix">
        ${z.map(n=>g`<label class="case">
            <input
              type="checkbox"
              name="colonnes"
              value=${n}
              .checked=${e.colonnes.includes(n)}
              aria-disabled=${n===t?`true`:`false`}
              aria-describedby=${n===t?`kf-ed-colonnes-aide`:y}
              @click=${e=>this._garderDerniere(e,n)}
              @change=${e=>this._basculerColonne(e,n)}
            />${w.colonnes[n]}
          </label>`)}
      </div>
      <span id="kf-ed-colonnes-aide" class="aide">${$().auMoinsUne}</span>
    </fieldset>`}_modeEnfants(){let e=this._config;return g`<fieldset>
      <legend>${$().rubriques.modeEnfants}</legend>
      ${this._radios(`mode_enfants`,Td,$().modes,e.mode_enfants,e=>this._changer({mode_enfants:e}),{auto:`kf-ed-mode-aide`})}
      <span id="kf-ed-mode-aide" class="aide">${$().modeAide}</span>
      ${e.mode_enfants===`non`?y:g`<fieldset aria-describedby="kf-ed-disposition-aide">
            <legend>${$().disposition}</legend>
            ${this._radios(`disposition_enfants`,Ed,$().dispositions,e.disposition_enfants,e=>this._changer({disposition_enfants:e}))}
            <span id="kf-ed-disposition-aide" class="aide">${$().dispositionAide}</span>
          </fieldset>`}
    </fieldset>`}_tablette(){let e=this._config,t=this._retourInvalide?`kf-ed-retour-aide kf-ed-retour-erreur`:`kf-ed-retour-aide`;return g`<fieldset>
      <legend>${$().rubriques.tablette}</legend>
      <div class="champ">
        <label for="kf-ed-retour">${$().retour}</label>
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
        ${this._retourInvalide?g`<span id="kf-ed-retour-erreur" class="erreur" role="alert">${$().retourInvalide}</span>`:y}
        <span id="kf-ed-retour-aide" class="aide">${$().retourAide}</span>
      </div>
    </fieldset>`}render(){let e=Ud(this._brute),t=typeof this._listes==`object`?this._listes:null;return g`<form aria-label=${$().titre} @submit=${e=>e.preventDefault()}>
      ${e.length?g`<div class="avertissement" role="status">
            ${e.map(e=>g`<p>${$().cleInconnue(e)}</p>`)}
          </div>`:y}
      ${this._listes===`injoignable`?g`<div class="avertissement" role="status"><p>${$().injoignable}</p></div>`:this._listes===`attente`&&this._connexion?g`<p class="aide" role="status">${$().chargement}</p>`:y}
      ${this._affichage()} ${this._vueDepart()} ${this._filtres(t)} ${this._colonnes()}
      ${this._modeEnfants()} ${this._tablette()}
    </form>`}});function ff(){try{return typeof localStorage>`u`?null:localStorage}catch{return null}}var pf=class extends yd{static properties={narrow:{type:Boolean},panel:{attribute:!1},route:{attribute:!1},_courante:{state:!0},_menuVues:{state:!0},_vuesEnregistrees:{state:!0},_fiche:{state:!0},_ecran:{state:!0},_utilisateurs:{state:!0},_erreurComptes:{state:!0},_destinataires:{state:!0},_erreurDestinataires:{state:!0},_choixModeEnfants:{state:!0},_menuModeles:{state:!0},_pageParametres:{state:!0},_brouillonModele:{state:!0},_choixPanneaux:{state:!0},_panneauxMontres:{state:!0}};static styles=[...yd.styles,su,ou];_applicationEnCours=!1;choisirModele=null;modeleParametres=null;_cheminTraite=null;ouvrirIcones=!1;ouvrirParametres=``;_sectionParametres=``;_aSignaler=[];_stockage=null;_chargementVues=Promise.resolve();constructor(){super(),this.narrow=!1,this.panel=void 0,this.route=void 0,this._courante=null,this._menuVues=!1,this._vuesEnregistrees=[],this._fiche=null,this._ecran=`tableau`,this._utilisateurs=null,this._erreurComptes=!1,this._destinataires=null,this._erreurDestinataires=!1,this._choixModeEnfants=oa(ff()),this._menuModeles=!1,this._pageParametres=``,this._brouillonModele=null,this._choixPanneaux=Bc(ff()),this._panneauxMontres=/* @__PURE__ */ new Set}_panneaux(e){if(!(this._ecran!==`parametres`&&this.gesteEnfants(e)))return{vue:this._vue?.type??`globale`,ouvert:e=>this._panneauOuvert(e),basculer:e=>this._reglerPanneaux([e],!this._panneauOuvert(e)),regler:(e,t)=>this._reglerPanneaux(e,t),montrer:e=>this._montrerPanneau(e)}}_panneauOuvert(e){return this._panneauxMontres.has(e)||(this._choixPanneaux.get(e)??Lc(e,this._etroit()))}_reglerPanneaux(e,t){let n=this._etat;n&&(this._glisser.annuler(),this._panneauxMontres=new Set([...this._panneauxMontres].filter(t=>!e.includes(t))),this._choixPanneaux=Hc(this._choixPanneaux,e,t,n),Vc(ff(),this._choixPanneaux))}async _montrerPanneau(e){this._panneauOuvert(e)||(this._panneauxMontres=/* @__PURE__ */ new Set([...this._panneauxMontres,e])),await this.updateComplete}_oublierParametresMontres(){this._panneauxMontres=new Set([...this._panneauxMontres].filter(e=>!e.startsWith(`param:`)))}_boutonPanneauReduit(e){let t=[...e.assignes.map(e=>`membre:${e}`),`groupe:${e.groupe}`,`projet:${e.projet}`];return!e.assignes.length&&!e.groupe&&t.push(`sans`),[...this.renderRoot.querySelectorAll(`[data-replier][aria-expanded="false"]`)].find(n=>{let r=n.dataset.replier??``;return r===`colonne:${e.statut}`||r===`prendre:${e.groupe}`||r.startsWith(`couloir:`)&&t.some(e=>r.endsWith(`:${e}`))})}_focusSurTicket(e){let t=this._etat,n=[...this.renderRoot.querySelectorAll(`[data-carte][data-ticket="${e}"]`)],r=t?.tickets.get(e),i=!!t&&this.filtrable(t)&&this._presence(t,e)===`masque`;(n.find(e=>!e.closest(`[hidden]`))??(r&&!i?this._boutonPanneauReduit(r):void 0)??pu(this.renderRoot))?.focus()}choixModeEnfants(){return this._choixModeEnfants}versionAttendue(){return this.panel?.config?.version}_etroit(){return this.narrow||this._largeurEtroite}surEnfantChoisi(){this._courante=null}surVueChoisie(){this._courante=null}avantEcranEnfant(){this._fiche=null}surGererEnvies(){this._ouvrirParametres(``,`envies`)}_boutonModeles(e){return this._acteur(e).profil===`parent`&&e.modeles!==null&&this._ecran!==`parametres`&&!this._ecranEnfant&&!this._modeEnfantsActif(e)}_contexte(e){return{...super._contexte(e),panneaux:this._panneaux(e),modeles:this._boutonModeles(e),menuModeles:this._menuModeles,filtrable:this.filtrable(e)}}filtrable(e){return!this._modeEnfantsActif(e)&&!(e.moi.profil===`ecran`&&!this._enfant)}_messageMasque=null;_effacerFiltres(){let e=this._vue&&rc(this._vue);e&&this._agir(e),this.updateComplete.then(()=>pu(this.renderRoot)?.focus())}_presence(e,t){let n=this._vue;return n?fc(e,n,t,this._maintenant,this.ecranTaches(e,n)):`absent`}_signalerMasques(e){let t=this._etat;if(!t||this._ecran!==`tableau`||this._ecranEnfant||!this.filtrable(t))return;let n=e.filter(e=>this._presence(t,e.id)===`masque`);if(!n.length)return;let r=[...new Set(n.map(e=>e.geste))],i=this.informer(()=>r.map(e=>w.filtrer.masque[e]).join(`. `),{libelle:()=>w.filtrer.toutEffacer,faire:()=>this._effacerFiltres()});this._messageMasque={id:i,vue:this._vue}}_fermerMessageMasque(){this._messageMasque&&this._messageMasque.vue!==this._vue&&(this._fermerNotification(this._messageMasque.id),this._messageMasque=null)}apresGeste(e,t){this._signalerMasques([{id:e,geste:t}])}async _depuisFiche(e,t){let n=this._fiche,r=this._etat,i=await e(),a=t(i);if(!a||!r||this._aSignaler.some(e=>e.fiche===n&&e.id===a.id))return i;let o=!r.tickets.has(a.id);if(!o&&this._presence(r,a.id)!==`montre`)return i;let s=o?`cree`:`enregistre`,c=this._fiche;return c?this._aSignaler.push({fiche:c,id:a.id,geste:s}):n&&this._signalerMasques([{id:a.id,geste:s}]),i}_agir(e){e.type===`modeles`?this._basculerMenuModeles():super._agir(e)}_basculerMenuModeles(){if(this._menuModeles)this._fermerMenuModeles();else{for(let e of this._notifications)e.info&&this._fermerNotification(e.id);this._menuModeles=!0}}_fermerMenuModeles(){this._menuModeles&&(this._menuModeles=!1,this.updateComplete.then(()=>this.renderRoot.querySelector(`[data-modeles]`)?.focus()))}_gererModeles(){this._menuModeles=!1,this._ouvrirParametres(`modeles`)}async appliquerModele(e,t={}){if(!this._applicationEnCours){this._applicationEnCours=!0,this._fermerMenuModeles();try{let n=await this._exigerClient().appel(`modele/appliquer`,{modele_id:e,...t});if(this._etat){let e=this._etat;for(let t of n.tickets)e=vr(e,t);this._majEtat(_r(e,n.ticket_ids))}let r=n.tickets,i=this._etat,a=i?.modeles?.get(e),o=i&&this.filtrable(i)?r.filter(e=>this._presence(i,e.id)===`masque`).length:0,s=()=>o?` ${w.filtrer.masque.modele(o)}`:``;this.informer(i&&a?()=>Mn(a,n,i)+s():()=>n.message+s(),r.length?{libelle:()=>w.modeles.annuler,faire:()=>void this._annulerApplication(r)}:void 0)}catch(e){this.notifier(T(()=>Ft(e,!1)))}finally{this._applicationEnCours=!1}}}async _annulerApplication(e){try{let t=await this._exigerClient().appel(`modele/annuler`,{tickets:e.map(e=>({ticket_id:e.id,version:e.version}))});this._etat&&this._majEtat(_r(this._etat,[])),this.informer(()=>Nn(t.archives.length,t.gardes.length))}catch(e){this.notifier(T(()=>Ft(e,!1)))}}_enregistrerCommeModele(e){let t=this._etat;t&&(this._brouillonModele=En(e,zt(this._maintenant),t))}_modeleEnregistre(e){this._brouillonModele=null,this.informer(()=>w.modeles.enregistre(e.nom))}surClientDemarre(e){this._stockage=new kc(e,ff(),this.horloge),e.addEventListener(`ready`,this._surPret),this._chargerVues()}avantArretClient(){this._connexion?.removeEventListener(`ready`,this._surPret)}_surPret=()=>{this._chargerVues()};_chargerVues(){let e=this._stockage;e&&(this._chargementVues=this._chargementVues.then(async()=>{let t=await e.charger();this._stockage===e&&t&&(this._vuesEnregistrees=t)}))}async _vuesPretes(){return await this._chargementVues,this._stockage&&!this._stockage.charge&&(this._chargerVues(),await this._chargementVues),this._stockage?.charge??!1}_surChangements(e){this._etat&&(super._surChangements(e),this._ecran===`parametres`&&e.some(e=>e.collection===`ecrans`||e.collection===`membre`)&&this._chargerUtilisateurs(),this._ecran===`parametres`&&e.some(e=>e.collection===`membre`)&&this._chargerDestinataires())}_majEtat(e){super._majEtat(e),this._vue&&=pc(this._vue,e),this._ecran===`parametres`&&!Ti(e.moi)&&(this._ecran=`tableau`,this.notifier(T(()=>({titre:w.erreurs.refusee,texte:w.parametres.refuses})))),(this._menuModeles||this._brouillonModele)&&!this._boutonModeles(e)&&this._ecran!==`parametres`&&(this._menuModeles=!1,this._brouillonModele=null),this._fiche&&!this._fichePermise(this._fiche,e)&&(this._fiche=null,this.notifier(T(()=>({titre:w.erreurs.refusee,texte:w.fiche.droitsChanges}))))}_fichePermise(e,t){let n=this._acteur(t);return e.mode===`edition`||e.mode===`regle`?bi(n):xi(n)===(e.simplifie?`simplifie`:`complet`)}_retourSelecteur(){super._retourSelecteur(),this._menuVues=!1,this._menuModeles=!1,this._brouillonModele=null,this._fiche=null}_basculerModeEnfants(){let e=this._etat;if(!e)return;let t=ua(this._modeEnfantsActif(e));sa(ff(),t),this._choixModeEnfants=t}_modeEnfantsAuto(){sa(ff(),`auto`),this._choixModeEnfants=`auto`}_creation(e,t,n){let r=xi(t);return r===`simplifie`?n?Ci(t,e.reglages)?`simplifie`:``:Si(t,e,[`idee`,`a_faire`]).length?`simplifie`:``:r??``}_creer(e,t,n){t.profil===`parent`?this._ouvrirCreation(`a_faire`):n?this._ouvrirEcranEnfant({type:`idee`,envie:!1}):this._ouvrirCreation(Si(t,e,[`idee`,`a_faire`])[0]??`idee`)}_ouvrirTicket(e){let t=this._etat;t&&t.tickets.has(e)&&(bi(this._acteur(t))&&!this.gesteEnfants(t)?this._fiche={mode:`edition`,ticketId:e}:this._apercu=e)}_ouvrirCreation(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(!Si(n,t,[e]).length)return;let r=this._vue,i=r?.type===`projet`?r.projets?.[0]??null:null;this._fiche={mode:`creation`,statut:e,projet:to(t,i),simplifie:xi(n)===`simplifie`}}_fermerFiche(e){if(this._fiche!==e)return;this._fiche=null;let t=this._aSignaler.filter(t=>t.fiche===e);this._aSignaler=[],this._signalerMasques(t),e.mode===`regle`?this.updateComplete.then(()=>{this.renderRoot.querySelector(`[data-regle="${e.recurrenceId}"]`)?.querySelector(`button.modifier-regle`)?.focus()}):e.mode===`edition`&&this.updateComplete.then(()=>this._focusSurTicket(e.ticketId))}_apiFiche(){let e=()=>this._exigerClient();return{creer:t=>this._depuisFiche(()=>e().creer(t),e=>e),modifier:(t,n,r)=>this._depuisFiche(()=>e().modifier(t,n,r),e=>e),valider:(t,n)=>this._depuisFiche(()=>e().valider(t,n),e=>e),ecarter:t=>e().ecarter(t),archiver:t=>e().archiver(t),supprimer:t=>e().supprimer(t),creerRecurrence:t=>this._depuisFiche(()=>e().creerRecurrence(t),e=>e.ticket),modifierRecurrence:(t,n,r)=>this._depuisFiche(()=>e().modifierRecurrence(t,n,r),e=>e.ticket),activerRecurrence:(t,n,r)=>e().activerRecurrence(t,n,r),apercuRecurrence:t=>e().apercuRecurrence(t)}}_ouvrirCarteDepuisParametres(e){this._ecran=`tableau`,this._ouvrirTicket(e)}_ouvrirRegleDepuisParametres(e){let t=this._etat;t&&t.recurrences.has(e)&&bi(this._acteur(t))&&(this._fiche={mode:`regle`,recurrenceId:e})}_ouvrirParametres(e=``,t=``){this._oublierParametresMontres(),this._sectionParametres=t,this._ecran=`parametres`,this._pageParametres=e,this._menuModeles=!1,this._fiche=null,this._apercu=null,this._ecranEnfant=null,this._chargerUtilisateurs(),this._chargerDestinataires()}async _chargerDestinataires(){let e=this._client;if(e)try{this._destinataires=await e.destinatairesNotifications(),this._erreurDestinataires=!1}catch{this._erreurDestinataires=!0}}async _testerNotification(e){let t=await this._exigerClient().testerNotification(e);return this._chargerDestinataires(),t}updated(e){super.updated(e),this.toggleAttribute(`data-mode-enfants`,this.renderRoot.querySelector(`.panneau.mode-enfants`)!==null)}willUpdate(e){super.willUpdate(e),(e.has(`route`)||e.has(`_etat`))&&this._traiterLien(),this._fermerMessageMasque()}_traiterLien(){let e=this.route,t=e?.path??``,n=/^\/ticket\/([^/?#]+)(\/modifier)?\/?$/.exec(t),r=/^\/a-verifier(?:\/([^/?#]+))?\/?$/.exec(t);if(!n&&!r){this._cheminTraite=null;return}if(t===this._cheminTraite||!this._etat)return;if(this._cheminTraite=t,r){this._lienAVerifier(r[1]),this._revenirAuPrefixe(e?.prefix);return}if(!n)return;let i=n[1];try{i=decodeURIComponent(i)}catch{}this._etat.tickets.has(i)?(this._ecran=`tableau`,this._fiche=null,n[2]?this._ouvrirTicket(i):this._apercu=i):this.notifier(T(()=>({titre:w.erreurs.introuvable,texte:w.lien.absent}))),this._revenirAuPrefixe(e?.prefix)}_lienAVerifier(e){let t=this._etat;if(!t)return;let n=e;if(n)try{n=decodeURIComponent(n)}catch{}if(this._ecran=`tableau`,this._fiche=null,this._acteur(t).profil===`parent`&&this.gesteEnfants(t)){this.informer(()=>w.verification.quitterModeEnfants);return}let r=n?t.tickets.get(n)?.verification?.etat===`a_verifier`:!1;this._ouvrirEcranEnfant({type:`a-verifier`,...n&&r?{ticketId:n}:{}}),n&&!t.tickets.has(n)&&this.notifier(T(()=>({titre:w.erreurs.introuvable,texte:w.lien.absent})))}_revenirAuPrefixe(e){let t=e||`/kanban-familial`;try{history.replaceState(history.state,``,t)}catch{}window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:!0},bubbles:!0,composed:!0}))}async _chargerUtilisateurs(){let e=this._client;if(!e)return null;try{let t=await e.lecture(`utilisateurs`);return this._utilisateurs=t?.utilisateurs??[],this._erreurComptes=!1,this._utilisateurs}catch{return this._erreurComptes=!0,null}}_choisirOnglet(e){let t=this._etat;if(!t)return;let n=this._acteur(t);if(e.startsWith(`enr:`)){this._ouvrirVueEnregistree(e.slice(4));return}let r;r=e===`globale`?Ei():e===`projet`?Di(ea(t)[0]?.id??null):e===`mes-taches`&&n.membreId||n.membreId&&!n.ecranPartage?Oi(n.membreId):ki(ji(t)?.id??ra(t)[0]?.id??null),this._vue=r,this._courante=null}_ouvrirVueEnregistree(e){let t=this._etat,n=this._vuesEnregistrees.find(t=>t.id===e);t&&n&&(this._vue=Oc(n,t),this._vue.type===`projet`&&!this._vue.projets&&(this._vue={...this._vue,projets:ea(t)[0]?[ea(t)[0].id]:null}),this._courante=e,this._menuVues=!1)}async _sauverVues(e){let t=this._stockage,n=!1;if(await this._vuesPretes()&&t&&this._stockage===t){let r=this._vuesEnregistrees,i=e(r);this._vuesEnregistrees=i,n=await t.enregistrer(i),!n&&this._vuesEnregistrees===i&&(this._vuesEnregistrees=r)}return n?null:(this._menuVues||this.notifier(T(()=>({titre:w.erreurs.erreur,texte:w.vues.nonEnregistree}))),w.vues.nonEnregistree)}async _enregistrerVue(e){let t=this._vue;if(!t)return null;if(!await this._vuesPretes())return w.vues.nonEnregistree;let n=wc(e,this._vuesEnregistrees);if(n)return n;let r=Ec(e,t),i=await this._sauverVues(e=>[...e,r]);return i||(this._courante=r.id),i}_epinglerVue(e){return this._sauverVues(t=>t.map(t=>t.id===e?{...t,epinglee:!t.epinglee}:t))}async _supprimerVue(e){let t=await this._sauverVues(t=>t.filter(t=>t.id!==e));return!t&&this._courante===e&&(this._courante=null),t}_ficheHtml(e){let t=this._fiche;return t?g`<kf-fiche
          .ctx=${e}
          .demande=${t}
          .ticket=${t.mode===`edition`?this._etat?.tickets.get(t.ticketId):void 0}
          .simplifie=${t.mode===`creation`&&t.simplifie}
          .aujourdhui=${zt(this._maintenant)}
          .ouvrirIcones=${this.ouvrirIcones}
          .api=${this._apiFiche()}
          .surEnregistrerModele=${t.mode===`edition`&&this._acteur(e.etat).profil===`parent`&&e.etat.modeles?e=>this._enregistrerCommeModele(e):null}
          .surFermer=${()=>this._fermerFiche(t)}
        ></kf-fiche>`:y}_dialogues(e){return g`${this._ficheHtml(e)}
    ${this._brouillonModele?g`<kf-fiche-modele
          .ctx=${e}
          .modele=${null}
          .initial=${this._brouillonModele}
          .etats=${this._hass?.states??null}
          .dialogue=${!0}
          .appel=${(e,t)=>this._exigerClient().appel(e,t)}
          .surEnregistre=${e=>this._modeleEnregistre(e)}
          .surFermer=${()=>this._brouillonModele=null}
        ></kf-fiche-modele>`:y}
    ${this._menuModeles&&e.modeles?g`<kf-menu-modeles
          .ctx=${e}
          .modeles=${rn(e.etat)}
          .choisirInitial=${this.choisirModele}
          .surAppliquer=${(e,t)=>void this.appliquerModele(e,t)}
          .surGerer=${()=>this._gererModeles()}
          .surFermer=${()=>this._fermerMenuModeles()}
        ></kf-menu-modeles>`:y}
    ${this._dialoguesCommuns(e)}
    ${this._menuVues?g`<kf-menu-vues
          .vues=${this._vuesEnregistrees.filter(t=>Dc(t,e.etat))}
          .surEnregistrer=${e=>this._enregistrerVue(e)}
          .surOuvrir=${e=>this._ouvrirVueEnregistree(e)}
          .surEpingler=${e=>this._epinglerVue(e)}
          .surSupprimer=${e=>this._supprimerVue(e)}
          .surFermer=${()=>this._menuVues=!1}
        ></kf-menu-vues>`:y}`}render(){let e=this._etroit(),t=this._etat,n=`panneau ${e?`etroit`:``} ${this._etatClient===`abonne`?``:`hors-ligne`}`;if(!t){let t=this._etatClient===`indisponible`?w.etat.nonCharge:this._etatClient===`session_expiree`?w.etat.sessionExpiree:w.etat.chargement;return g`<div class=${n}>
        <kf-entete .etroit=${e} .etatClient=${this._etatClient}></kf-entete>
        <p class="message-central" role="status">${t}</p>
        ${this._notificationsHtml()}
      </div>`}let r=this._contexte(t),i=r.acteur,a=t.moi.profil===`ecran`,o=this._enfant?t.membres.get(this._enfant)??null:null,s=a&&![...t.membres.values()].some(e=>e.role===`enfant`&&!e.archive),c=a&&!this._enfant&&!s,l=s&&!this._enfant?Ei():this._vue??Ei(),u=this._ecran===`parametres`&&Ti(t.moi),d=this._modeEnfantsActif(t)&&!s,f=d&&!u&&!c;return g`<div class="${n} ${d&&!u?`mode-enfants`:``}">
      <kf-entete
        .modeEnfants=${d&&!u}
        .interrupteur=${u?null:da(t.moi,d)}
        .horloge=${this.horloge}
        .surModeEnfants=${()=>this._basculerModeEnfants()}
        .retourAuto=${t.moi.profil===`parent`&&!u&&this._choixModeEnfants!==`auto`}
        .surRetourAuto=${()=>this._modeEnfantsAuto()}
        .ctx=${r}
        .vue=${c||u?null:l}
        .epinglees=${this._vuesEnregistrees.filter(e=>e.epinglee&&Dc(e,t))}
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
        .parametres=${Ti(t.moi)&&!u}
        .surCreer=${()=>this._creer(t,i,d)}
        .modeles=${r.modeles??!1}
        .menuModeles=${this._menuModeles}
        .surModeles=${()=>this._basculerMenuModeles()}
        .surParametres=${()=>this._ouvrirParametres()}
        .aValider=${i.profil===`parent`&&!u?ru(t.tickets.values()).length:0}
        .surAValider=${()=>this._ouvrirEcranEnfant({type:`a-valider`})}
        .aVerifier=${i.profil===`parent`&&!u&&!d?ws(t.tickets.values()).length:0}
        .surAVerifier=${()=>this._ouvrirEcranEnfant({type:`a-verifier`})}
      ></kf-entete>
      ${this._bandeaux(t,i)}
      <div class="contenu">
        ${!u&&!c&&this._ecranEnfant?this._ecranPlein(r,this._ecranEnfant):u?g`<kf-parametres
              .ctx=${r}
              .utilisateurs=${this._utilisateurs}
              .erreurComptes=${this._erreurComptes}
              .destinataires=${this._destinataires}
              .erreurDestinataires=${this._erreurDestinataires}
              .tester=${e=>this._testerNotification(e)}
              .personnes=${Mr(this._hass?.states)}
              .etats=${this._hass?.states??null}
              .appel=${(e,t)=>this._exigerClient().appel(e,t)}
              .lireComptes=${()=>this._chargerUtilisateurs()}
              .ouvrirCarte=${e=>this._ouvrirCarteDepuisParametres(e)}
              .ouvrirRegle=${e=>this._ouvrirRegleDepuisParametres(e)}
              .lireApercu=${e=>this._exigerClient().apercuRecurrence(e)}
              .ouvrir=${this._sectionParametres||this.ouvrirParametres}
              .page=${this._pageParametres}
              .modeleOuvert=${this.modeleParametres}
              .surPage=${e=>this._pageParametres=e}
              .surRetour=${()=>this._ecran=`tableau`}
            ></kf-parametres>`:c?g`<kf-qui-es-tu
                .etat=${t}
                .enfants=${d}
                .etroit=${e}
                .surChoisir=${e=>this._choisirEnfant(e)}
              ></kf-qui-es-tu>`:f?g`<kf-vue-enfants
                  .ctx=${r}
                  .tickets=${Ni(r.etat,r.maintenant)}
                  .enfants=${fa(t,l)}
                  .choisi=${i.profil===`enfant`?i.membreId:null}
                  .ecranPartage=${a}
                  .felicitations=${this._felicitations}
                ></kf-vue-enfants>`:g`${s?g`<div class="bandeau alerte" role="status">${w.ecran.aucunEnfant}</div>`:y}
                ${this._contenu(r,l)}`}
      </div>
      ${c?y:u?this._fiche?.mode===`regle`?this._ficheHtml(r):y:this._dialogues(r)}
      ${this._notificationsHtml()}
      <div data-fantome></div>
    </div>`}};D(`kanban-familial-panel`,pf);export{pf as KanbanFamilialPanel,hd as LARGEUR_ETROITE_PX,md as PROTOCOLE,gd as lireVersionModule};