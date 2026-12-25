import { i as TemplatePortal, t as BasePortalOutlet } from "./_dom-portal-outlet-chunk-CQHIFvJ4.js";
import { r as _defineProperty } from "./asyncToGenerator-CE9zIWF7.js";
import { $n as Output, Er as ViewContainerRef, Gi as setClassMetadata, In as Input, Mo as ɵɵgetInheritedFactory, Pl as ɵɵdefineInjector, Tc as EventEmitter, Zn as NgModuleRef$1, ao as ɵɵdefineDirective, la as ɵɵInheritDefinitionFeature, ml as inject, oo as ɵɵdefineNgModule, qn as NgModule, vr as TemplateRef, wn as Directive, yc as DOCUMENT } from "./core-BzVHCJ5n.js";
// node_modules/@angular/cdk/fesm2022/portal.mjs
var _CdkPortal;
var _CdkPortalOutlet;
var _PortalModule;
var CdkPortal = class extends TemplatePortal {
	constructor() {
		const templateRef = inject(TemplateRef);
		const viewContainerRef = inject(ViewContainerRef);
		super(templateRef, viewContainerRef);
	}
};
_CdkPortal = CdkPortal;
_defineProperty(CdkPortal, "ɵfac", function CdkPortal_Factory(__ngFactoryType__) {
	return new (__ngFactoryType__ || _CdkPortal)();
});
_defineProperty(CdkPortal, "ɵdir", /*@__PURE__*/ ɵɵdefineDirective({
	type: _CdkPortal,
	selectors: [[
		"",
		"cdkPortal",
		""
	]],
	exportAs: ["cdkPortal"],
	features: [ɵɵInheritDefinitionFeature]
}));
(() => {
	(typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(CdkPortal, [{
		type: Directive,
		args: [{
			selector: "[cdkPortal]",
			exportAs: "cdkPortal"
		}]
	}], () => [], null);
})();
var CdkPortalOutlet = class extends BasePortalOutlet {
	constructor(..._args) {
		super(..._args);
		_defineProperty(this, "_moduleRef", inject(NgModuleRef$1, { optional: true }));
		_defineProperty(this, "_document", inject(DOCUMENT));
		_defineProperty(this, "_viewContainerRef", inject(ViewContainerRef));
		_defineProperty(this, "_isInitialized", false);
		_defineProperty(this, "_attachedRef", null);
		_defineProperty(this, "attached", new EventEmitter());
		_defineProperty(this, "attachDomPortal", (portal) => {
			const element = portal.element;
			if (!element.parentNode && (typeof ngDevMode === "undefined" || ngDevMode)) throw Error("DOM portal content must be attached to a parent node.");
			const anchorNode = this._document.createComment("dom-portal");
			portal.setAttachedHost(this);
			element.parentNode.insertBefore(anchorNode, element);
			this._insertContent(element);
			this._attachedPortal = portal;
			super.setDisposeFn(() => {
				var _anchorNode$parentNod;
				return (_anchorNode$parentNod = anchorNode.parentNode) === null || _anchorNode$parentNod === void 0 ? void 0 : _anchorNode$parentNod.replaceChild(element, anchorNode);
			});
		});
	}
	get portal() {
		return this._attachedPortal;
	}
	set portal(portal) {
		if (this.hasAttached() && !portal && !this._isInitialized) return;
		if (this.hasAttached()) super.detach();
		if (portal) super.attach(portal);
		this._attachedPortal = portal || null;
	}
	get attachedRef() {
		return this._attachedRef;
	}
	ngOnInit() {
		this._isInitialized = true;
	}
	ngOnDestroy() {
		super.dispose();
		this._attachedRef = this._attachedPortal = null;
	}
	attachComponentPortal(portal) {
		portal.setAttachedHost(this);
		const viewContainerRef = portal.viewContainerRef != null ? portal.viewContainerRef : this._viewContainerRef;
		const ref = viewContainerRef.createComponent(portal.component, {
			index: viewContainerRef.length,
			injector: portal.injector || viewContainerRef.injector,
			projectableNodes: portal.projectableNodes || void 0,
			ngModuleRef: this._moduleRef || void 0,
			bindings: portal.bindings || void 0,
			directives: portal.directives || void 0
		});
		if (viewContainerRef !== this._viewContainerRef) this._insertContent(ref.hostView.rootNodes[0]);
		super.setDisposeFn(() => ref.destroy());
		this._attachedPortal = portal;
		this._attachedRef = ref;
		this.attached.emit(ref);
		return ref;
	}
	attachTemplatePortal(portal) {
		portal.setAttachedHost(this);
		const viewRef = this._viewContainerRef.createEmbeddedView(portal.templateRef, portal.context, { injector: portal.injector });
		super.setDisposeFn(() => this._viewContainerRef.clear());
		this._attachedPortal = portal;
		this._attachedRef = viewRef;
		this.attached.emit(viewRef);
		return viewRef;
	}
	_insertContent(content) {
		const nativeElement = this._viewContainerRef.element.nativeElement;
		if (nativeElement.nodeType === nativeElement.ELEMENT_NODE) nativeElement.appendChild(content);
		else {
			var _nativeElement$parent;
			(_nativeElement$parent = nativeElement.parentNode) === null || _nativeElement$parent === void 0 || _nativeElement$parent.insertBefore(content, nativeElement);
		}
	}
};
_CdkPortalOutlet = CdkPortalOutlet;
_defineProperty(CdkPortalOutlet, "ɵfac", /*@__PURE__*/ (() => {
	let ɵCdkPortalOutlet_BaseFactory = void 0;
	return function CdkPortalOutlet_Factory(__ngFactoryType__) {
		return (ɵCdkPortalOutlet_BaseFactory || (ɵCdkPortalOutlet_BaseFactory = ɵɵgetInheritedFactory(_CdkPortalOutlet)))(__ngFactoryType__ || _CdkPortalOutlet);
	};
})());
_defineProperty(CdkPortalOutlet, "ɵdir", /*@__PURE__*/ ɵɵdefineDirective({
	type: _CdkPortalOutlet,
	selectors: [[
		"",
		"cdkPortalOutlet",
		""
	]],
	inputs: { portal: [
		0,
		"cdkPortalOutlet",
		"portal"
	] },
	outputs: { attached: "attached" },
	exportAs: ["cdkPortalOutlet"],
	features: [ɵɵInheritDefinitionFeature]
}));
(() => {
	(typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(CdkPortalOutlet, [{
		type: Directive,
		args: [{
			selector: "[cdkPortalOutlet]",
			exportAs: "cdkPortalOutlet"
		}]
	}], null, {
		portal: [{
			type: Input,
			args: ["cdkPortalOutlet"]
		}],
		attached: [{ type: Output }]
	});
})();
var PortalModule = class {};
_PortalModule = PortalModule;
_defineProperty(PortalModule, "ɵfac", function PortalModule_Factory(__ngFactoryType__) {
	return new (__ngFactoryType__ || _PortalModule)();
});
_defineProperty(PortalModule, "ɵmod", /*@__PURE__*/ ɵɵdefineNgModule({
	type: _PortalModule,
	imports: [CdkPortal, CdkPortalOutlet],
	exports: [CdkPortal, CdkPortalOutlet]
}));
_defineProperty(PortalModule, "ɵinj", /*@__PURE__*/ ɵɵdefineInjector({}));
(() => {
	(typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(PortalModule, [{
		type: NgModule,
		args: [{
			imports: [CdkPortal, CdkPortalOutlet],
			exports: [CdkPortal, CdkPortalOutlet]
		}]
	}], null, null);
})();
export { CdkPortalOutlet as n, CdkPortal as t };
