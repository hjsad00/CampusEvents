import{t as l}from"./chunk-C18iMAaF.js";import{t as b}from"./chunk-Dnx9r_w6.js";import{A as By,An as tm,B as Gw,Bn as y,C as AI,D as Be,Dn as sm,Dt as Tm,E as BT,F as Et,Fn as wd,Ft as Wf,Hn as yd,I as FT,It as Wl,J as Jy,Jt as Zw,Lt as Ww,M as D_,Nt as Vl,O as Bm,P as Ee,Pt as Vw,Qt as c2,Sn as ql,Tn as re,U as Ho,Ut as Yu,Vn as y_,W as Im,X as LB,Xt as _m,Y as Ke,Z as La,Zt as am,an as gm,b as $r,bt as Rr,d as At,en as d8,f as it$1,fn as kw,ft as Ow,gn as nm,h as Y,in as gC,j as CC,jt as Uw,k as Bs,kt as Ui,m as Ut,on as h,p as st$1,pn as lm,q as Js,qt as Zl,rt as Mt,sn as h8,st as Nw,tt as Me,un as ip,vt as RC,wt as St,xn as qf,z as Gl,zn as xw,zt as XC}from"./main-ADK7BGLX.js";import{t as u}from"./chunk-DXnQcAEF.js";import{a as Wr,c as ke,l as tt$1,n as Me$1,o as Xt,r as Pe,s as Za,t as Kr,u as zn}from"./chunk-0uBBh5cw.js";import{t as F}from"./chunk-DK-obcO6.js";import{a as Fn,l as Qt,m as ee,s as Mn,t as $e,u as S}from"./chunk-Bs4EFD6E.js";import{t as d}from"./chunk-BIF9Ebi9.js";var He=(()=>{class a{labelPosition=`after`;static ɵfac=function(d){return new(d||a)};static ɵcmp=(function(){return St({type:a,selectors:[[``,`mat-internal-form-field`,``]],hostAttrs:[1,`mdc-form-field`,`mat-internal-form-field`],hostVars:2,hostBindings:function(c,o){c&2&&Rr(`mdc-form-field--align-end`,o.labelPosition===`before`)},inputs:{labelPosition:`labelPosition`},ngContentSelectors:[`*`],decls:1,vars:0,template:function(c,o){c&1&&(Gl(),Wl(0))},styles:[`.mat-internal-form-field {
  -moz-osx-font-smoothing: grayscale;
  -webkit-font-smoothing: antialiased;
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}
.mat-internal-form-field > label, .mat-internal-form-field > .mat-internal-form-field-label {
  margin-left: 0;
  margin-right: auto;
  padding-left: 4px;
  padding-right: 0;
  order: 0;
}
[dir=rtl] .mat-internal-form-field > label, [dir=rtl] .mat-internal-form-field > .mat-internal-form-field-label {
  margin-left: auto;
  margin-right: 0;
  padding-left: 0;
  padding-right: 4px;
}

.mdc-form-field--align-end > label, .mdc-form-field--align-end > .mat-internal-form-field-label {
  margin-left: auto;
  margin-right: 0;
  padding-left: 0;
  padding-right: 4px;
  order: -1;
}
[dir=rtl] .mdc-form-field--align-end .mdc-form-field--align-end label, [dir=rtl] .mdc-form-field--align-end .mdc-form-field--align-end .mat-internal-form-field-label {
  margin-left: 0;
  margin-right: auto;
  padding-left: 4px;
  padding-right: 0;
}
`],encapsulation:2})})()}return a})();var tt=new y(`mat-slide-toggle-default-options`,{providedIn:`root`,factory:()=>({disableToggleValue:!1,hideIcon:!1,disabledInteractive:!1})});var V=class{source;checked;constructor(i,e){this.source=i,this.checked=e}};var B=(()=>{class a{_elementRef=h(Ee);_focusMonitor=h(BT);_changeDetectorRef=h(XC);defaults=h(tt);_injector=h(re);_signalFormField=null;_onChange=e=>{};_onTouched=()=>{};_validatorOnChange=()=>{};_uniqueId;_checked=!1;_createChangeEvent(e){return new V(this,e)}_labelId;get buttonId(){return`${this.id||this._uniqueId}-button`}_switchElement;focus(){this._switchElement.nativeElement.focus()}_noopAnimations=Jy();_focused=!1;name=null;id;labelPosition=`after`;ariaLabel=null;ariaLabelledby=null;ariaDescribedby;required=!1;color;disabled=!1;fullWidth=!1;disableRipple=!1;tabIndex=0;get checked(){return this._checked}set checked(e){this._checked=e,this._changeDetectorRef.markForCheck()}hideIcon;disabledInteractive;change=new Me;toggleChange=new Me;get inputId(){return`${this.id||this._uniqueId}-input`}constructor(){h(yd).load(h8);let e=h(new Js(`tabindex`),{optional:!0}),d=this.defaults;this.tabIndex=e==null?0:parseInt(e)||0,this.color=d.color||`accent`,this.id=this._uniqueId=h(wd).getId(`mat-mdc-slide-toggle-`),this.hideIcon=d.hideIcon??!1,this.disabledInteractive=d.disabledInteractive??!1,this._labelId=this._uniqueId+`-label`}ngOnInit(){this._signalFormField=this._injector.get(Pe,void 0,{optional:!0,self:!0})}ngAfterContentInit(){this._focusMonitor.monitor(this._elementRef,!0).subscribe(e=>{e===`keyboard`||e===`program`?(this._focused=!0,this._changeDetectorRef.markForCheck()):e||Promise.resolve().then(()=>{this._focused=!1,this._onTouched(),this._changeDetectorRef.markForCheck()})})}ngOnChanges(e){e.required&&this._validatorOnChange()}ngOnDestroy(){this._focusMonitor.stopMonitoring(this._elementRef)}writeValue(e){this.checked=!!e}registerOnChange(e){this._onChange=e}registerOnTouched(e){this._onTouched=e}validate(e){return this.required&&e.value!==!0&&!this._signalFormField?{required:!0}:null}registerOnValidatorChange(e){this._validatorOnChange=e}setDisabledState(e){this.disabled=e,this._changeDetectorRef.markForCheck()}toggle(){this.checked=!this.checked,this._onChange(this.checked)}_emitChangeEvent(){this._onChange(this.checked),this.change.emit(this._createChangeEvent(this.checked))}_handleClick(){this.disabled||(this.toggleChange.emit(),this.defaults.disableToggleValue||(this.checked=!this.checked,this._onChange(this.checked),this.change.emit(new V(this,this.checked))))}_getAriaLabelledBy(){return this.ariaLabelledby?this.ariaLabelledby:this.ariaLabel?null:this._labelId}static ɵfac=function(d){return new(d||a)};static ɵcmp=(function(){let e=[`switch`],d=[`*`];function c(o,b){o&1&&(Bs(0,`span`,11),ip(),Bs(1,`svg`,13),nm(2,`path`,14),Vl(),Bs(3,`svg`,15),nm(4,`path`,16),Vl()())}return St({type:a,selectors:[[`mat-slide-toggle`]],viewQuery:function(b,l){if(b&1&&lm(e,5),b&2){let m;Gw(m=Ww())&&(l._switchElement=m.first)}},hostAttrs:[1,`mat-mdc-slide-toggle`],hostVars:15,hostBindings:function(b,l){b&2&&(sm(`id`,l.id),Ho(`tabindex`,null)(`aria-label`,null)(`name`,null)(`aria-labelledby`,null),ql(l.color?`mat-`+l.color:``),Rr(`mat-mdc-slide-toggle-focused`,l._focused)(`mat-mdc-slide-toggle-checked`,l.checked)(`mat-slide-toggle-full-width`,l.fullWidth)(`_mat-animation-noopable`,l._noopAnimations))},inputs:{name:`name`,id:`id`,labelPosition:`labelPosition`,ariaLabel:[0,`aria-label`,`ariaLabel`],ariaLabelledby:[0,`aria-labelledby`,`ariaLabelledby`],ariaDescribedby:[0,`aria-describedby`,`ariaDescribedby`],required:[2,`required`,`required`,Bm],color:`color`,disabled:[2,`disabled`,`disabled`,Bm],fullWidth:[2,`fullWidth`,`fullWidth`,Bm],disableRipple:[2,`disableRipple`,`disableRipple`,Bm],tabIndex:[2,`tabIndex`,`tabIndex`,o=>o==null?0:LB(o)],checked:[2,`checked`,`checked`,Bm],hideIcon:[2,`hideIcon`,`hideIcon`,Bm],disabledInteractive:[2,`disabledInteractive`,`disabledInteractive`,Bm]},outputs:{change:`change`,toggleChange:`toggleChange`},exportAs:[`matSlideToggle`],features:[Tm([{provide:ee,useExisting:Ui(()=>a),multi:!0},{provide:S,useExisting:a,multi:!0}]),Yu],ngContentSelectors:d,decls:14,vars:27,consts:[[`switch`,``],[`mat-internal-form-field`,``,3,`labelPosition`],[`role`,`switch`,`type`,`button`,1,`mdc-switch`,3,`click`,`tabIndex`,`disabled`],[1,`mat-mdc-slide-toggle-touch-target`],[1,`mdc-switch__track`],[1,`mdc-switch__handle-track`],[1,`mdc-switch__handle`],[1,`mdc-switch__shadow`],[1,`mdc-elevation-overlay`],[1,`mdc-switch__ripple`],[`mat-ripple`,``,1,`mat-mdc-slide-toggle-ripple`,`mat-focus-indicator`,3,`matRippleTrigger`,`matRippleDisabled`,`matRippleCentered`],[1,`mdc-switch__icons`],[1,`mdc-label`,3,`click`,`for`],[`viewBox`,`0 0 24 24`,`aria-hidden`,`true`,1,`mdc-switch__icon`,`mdc-switch__icon--on`],[`d`,`M19.69,5.23L8.96,15.96l-4.23-4.23L2.96,13.5l6,6L21.46,7L19.69,5.23z`],[`viewBox`,`0 0 24 24`,`aria-hidden`,`true`,1,`mdc-switch__icon`,`mdc-switch__icon--off`],[`d`,`M20 13H4v-2h16v2z`]],template:function(b,l){if(b&1&&(Gl(),Bs(0,`div`,1)(1,`button`,2,0),am(`click`,function(){return l._handleClick()}),nm(3,`div`,3)(4,`span`,4),Bs(5,`span`,5)(6,`span`,6)(7,`span`,7),nm(8,`span`,8),Vl(),Bs(9,`span`,9),nm(10,`span`,10),Vl(),Nw(11,c,5,0,`span`,11),Vl()()(),Bs(12,`label`,12),am(`click`,function(y){return y.stopPropagation()}),Wl(13),Vl()()),b&2){let m=Zw(2);tm(`labelPosition`,l.labelPosition),AI(),Rr(`mdc-switch--selected`,l.checked)(`mdc-switch--unselected`,!l.checked)(`mdc-switch--checked`,l.checked)(`mdc-switch--disabled`,l.disabled)(`mat-mdc-slide-toggle-disabled-interactive`,l.disabledInteractive),tm(`tabIndex`,l.disabled&&!l.disabledInteractive?-1:l.tabIndex)(`disabled`,l.disabled&&!l.disabledInteractive),Ho(`id`,l.buttonId)(`name`,l.name)(`aria-label`,l.ariaLabel)(`aria-labelledby`,l._getAriaLabelledBy())(`aria-describedby`,l.ariaDescribedby)(`aria-required`,l.required||null)(`aria-checked`,l.checked)(`aria-disabled`,l.disabled&&l.disabledInteractive?`true`:null),AI(9),tm(`matRippleTrigger`,m)(`matRippleDisabled`,l.disableRipple||l.disabled)(`matRippleCentered`,!0),AI(),xw(l.hideIcon?-1:11),AI(),tm(`for`,l.buttonId),Ho(`id`,l._labelId)}},dependencies:[d8,He],styles:[`.mdc-switch {
  align-items: center;
  background: none;
  border: none;
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  margin: 0;
  outline: none;
  overflow: visible;
  padding: 0;
  position: relative;
  width: var(--%NS%mat-slide-toggle-track-width, 52px);
}
.mdc-switch.mdc-switch--disabled {
  cursor: default;
  pointer-events: none;
}
.mdc-switch.mat-mdc-slide-toggle-disabled-interactive {
  pointer-events: auto;
}

.mdc-switch__track {
  overflow: hidden;
  position: relative;
  width: 100%;
  height: var(--%NS%mat-slide-toggle-track-height, 32px);
  border-radius: var(--%NS%mat-slide-toggle-track-shape, var(--%NS%mat-sys-corner-full));
}
.mdc-switch--disabled.mdc-switch .mdc-switch__track {
  opacity: var(--%NS%mat-slide-toggle-disabled-track-opacity, 0.12);
}
.mdc-switch__track::before, .mdc-switch__track::after {
  border: 1px solid transparent;
  border-radius: inherit;
  box-sizing: border-box;
  content: "";
  height: 100%;
  left: 0;
  position: absolute;
  width: 100%;
  border-width: var(--%NS%mat-slide-toggle-track-outline-width, 2px);
  border-color: var(--%NS%mat-slide-toggle-track-outline-color, var(--%NS%mat-sys-outline));
}
.mdc-switch--selected .mdc-switch__track::before, .mdc-switch--selected .mdc-switch__track::after {
  border-width: var(--%NS%mat-slide-toggle-selected-track-outline-width, 2px);
  border-color: var(--%NS%mat-slide-toggle-selected-track-outline-color, transparent);
}
.mdc-switch--disabled .mdc-switch__track::before, .mdc-switch--disabled .mdc-switch__track::after {
  border-width: var(--%NS%mat-slide-toggle-disabled-unselected-track-outline-width, 2px);
  border-color: var(--%NS%mat-slide-toggle-disabled-unselected-track-outline-color, var(--%NS%mat-sys-on-surface));
}
@media (forced-colors: active) {
  .mdc-switch__track {
    border-color: currentColor;
  }
}
.mdc-switch__track::before {
  transition: transform 75ms 0ms cubic-bezier(0, 0, 0.2, 1);
  transform: translateX(0);
  background: var(--%NS%mat-slide-toggle-unselected-track-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch--selected .mdc-switch__track::before {
  transition: transform 75ms 0ms cubic-bezier(0.4, 0, 0.6, 1);
  transform: translateX(100%);
}
[dir=rtl] .mdc-switch--selected .mdc-switch--selected .mdc-switch__track::before {
  transform: translateX(-100%);
}
.mdc-switch--selected .mdc-switch__track::before {
  opacity: var(--%NS%mat-slide-toggle-hidden-track-opacity, 0);
  transition: var(--%NS%mat-slide-toggle-hidden-track-transition, opacity 75ms);
}
.mdc-switch--unselected .mdc-switch__track::before {
  opacity: var(--%NS%mat-slide-toggle-visible-track-opacity, 1);
  transition: var(--%NS%mat-slide-toggle-visible-track-transition, opacity 75ms);
}
.mdc-switch:enabled:hover:not(:focus):not(:active) .mdc-switch__track::before {
  background: var(--%NS%mat-slide-toggle-unselected-hover-track-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch:enabled:focus:not(:active) .mdc-switch__track::before {
  background: var(--%NS%mat-slide-toggle-unselected-focus-track-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch:enabled:active .mdc-switch__track::before {
  background: var(--%NS%mat-slide-toggle-unselected-pressed-track-color, var(--%NS%mat-sys-surface-variant));
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:hover:not(:focus):not(:active) .mdc-switch__track::before, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:focus:not(:active) .mdc-switch__track::before, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:active .mdc-switch__track::before, .mdc-switch.mdc-switch--disabled .mdc-switch__track::before {
  background: var(--%NS%mat-slide-toggle-disabled-unselected-track-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch__track::after {
  transform: translateX(-100%);
  background: var(--%NS%mat-slide-toggle-selected-track-color, var(--%NS%mat-sys-primary));
}
[dir=rtl] .mdc-switch__track::after {
  transform: translateX(100%);
}
.mdc-switch--selected .mdc-switch__track::after {
  transform: translateX(0);
}
.mdc-switch--selected .mdc-switch__track::after {
  opacity: var(--%NS%mat-slide-toggle-visible-track-opacity, 1);
  transition: var(--%NS%mat-slide-toggle-visible-track-transition, opacity 75ms);
}
.mdc-switch--unselected .mdc-switch__track::after {
  opacity: var(--%NS%mat-slide-toggle-hidden-track-opacity, 0);
  transition: var(--%NS%mat-slide-toggle-hidden-track-transition, opacity 75ms);
}
.mdc-switch:enabled:hover:not(:focus):not(:active) .mdc-switch__track::after {
  background: var(--%NS%mat-slide-toggle-selected-hover-track-color, var(--%NS%mat-sys-primary));
}
.mdc-switch:enabled:focus:not(:active) .mdc-switch__track::after {
  background: var(--%NS%mat-slide-toggle-selected-focus-track-color, var(--%NS%mat-sys-primary));
}
.mdc-switch:enabled:active .mdc-switch__track::after {
  background: var(--%NS%mat-slide-toggle-selected-pressed-track-color, var(--%NS%mat-sys-primary));
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:hover:not(:focus):not(:active) .mdc-switch__track::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:focus:not(:active) .mdc-switch__track::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:active .mdc-switch__track::after, .mdc-switch.mdc-switch--disabled .mdc-switch__track::after {
  background: var(--%NS%mat-slide-toggle-disabled-selected-track-color, var(--%NS%mat-sys-on-surface));
}

.mdc-switch__handle-track {
  height: 100%;
  pointer-events: none;
  position: absolute;
  top: 0;
  transition: transform 75ms 0ms cubic-bezier(0.4, 0, 0.2, 1);
  left: 0;
  right: auto;
  transform: translateX(0);
  width: calc(100% - var(--%NS%mat-slide-toggle-handle-width));
}
[dir=rtl] .mdc-switch__handle-track {
  left: auto;
  right: 0;
}
.mdc-switch--selected .mdc-switch__handle-track {
  transform: translateX(100%);
}
[dir=rtl] .mdc-switch--selected .mdc-switch__handle-track {
  transform: translateX(-100%);
}

.mdc-switch__handle {
  display: flex;
  pointer-events: auto;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  left: 0;
  right: auto;
  transition: width 75ms cubic-bezier(0.4, 0, 0.2, 1), height 75ms cubic-bezier(0.4, 0, 0.2, 1), margin 75ms cubic-bezier(0.4, 0, 0.2, 1);
  width: var(--%NS%mat-slide-toggle-handle-width);
  height: var(--%NS%mat-slide-toggle-handle-height);
  border-radius: var(--%NS%mat-slide-toggle-handle-shape, var(--%NS%mat-sys-corner-full));
}
[dir=rtl] .mdc-switch__handle {
  left: auto;
  right: 0;
}
.mat-mdc-slide-toggle .mdc-switch--unselected .mdc-switch__handle {
  width: var(--%NS%mat-slide-toggle-unselected-handle-size, 16px);
  height: var(--%NS%mat-slide-toggle-unselected-handle-size, 16px);
  margin: var(--%NS%mat-slide-toggle-unselected-handle-horizontal-margin, 0 8px);
}
.mat-mdc-slide-toggle .mdc-switch--unselected .mdc-switch__handle:has(.mdc-switch__icons) {
  margin: var(--%NS%mat-slide-toggle-unselected-with-icon-handle-horizontal-margin, 0 4px);
}
.mat-mdc-slide-toggle .mdc-switch--selected .mdc-switch__handle {
  width: var(--%NS%mat-slide-toggle-selected-handle-size, 24px);
  height: var(--%NS%mat-slide-toggle-selected-handle-size, 24px);
  margin: var(--%NS%mat-slide-toggle-selected-handle-horizontal-margin, 0 24px);
}
.mat-mdc-slide-toggle .mdc-switch--selected .mdc-switch__handle:has(.mdc-switch__icons) {
  margin: var(--%NS%mat-slide-toggle-selected-with-icon-handle-horizontal-margin, 0 24px);
}
.mat-mdc-slide-toggle .mdc-switch__handle:has(.mdc-switch__icons) {
  width: var(--%NS%mat-slide-toggle-with-icon-handle-size, 24px);
  height: var(--%NS%mat-slide-toggle-with-icon-handle-size, 24px);
}
.mat-mdc-slide-toggle .mdc-switch:active:not(.mdc-switch--disabled) .mdc-switch__handle {
  width: var(--%NS%mat-slide-toggle-pressed-handle-size, 28px);
  height: var(--%NS%mat-slide-toggle-pressed-handle-size, 28px);
}
.mat-mdc-slide-toggle .mdc-switch--%NS%selected:active:not(.mdc-switch--disabled) .mdc-switch__handle {
  margin: var(--%NS%mat-slide-toggle-selected-pressed-handle-horizontal-margin, 0 22px);
}
.mat-mdc-slide-toggle .mdc-switch--%NS%unselected:active:not(.mdc-switch--disabled) .mdc-switch__handle {
  margin: var(--%NS%mat-slide-toggle-unselected-pressed-handle-horizontal-margin, 0 2px);
}
.mdc-switch--disabled.mdc-switch--selected .mdc-switch__handle::after {
  opacity: var(--%NS%mat-slide-toggle-disabled-selected-handle-opacity, 1);
}
.mdc-switch--disabled.mdc-switch--unselected .mdc-switch__handle::after {
  opacity: var(--%NS%mat-slide-toggle-disabled-unselected-handle-opacity, 0.38);
}
.mdc-switch__handle::before, .mdc-switch__handle::after {
  border: 1px solid transparent;
  border-radius: inherit;
  box-sizing: border-box;
  content: "";
  width: 100%;
  height: 100%;
  left: 0;
  position: absolute;
  top: 0;
  transition: background-color 75ms 0ms cubic-bezier(0.4, 0, 0.2, 1), border-color 75ms 0ms cubic-bezier(0.4, 0, 0.2, 1);
  z-index: -1;
}
@media (forced-colors: active) {
  .mdc-switch__handle::before, .mdc-switch__handle::after {
    border-color: currentColor;
  }
}
.mdc-switch--%NS%selected:enabled .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-selected-handle-color, var(--%NS%mat-sys-on-primary));
}
.mdc-switch--%NS%selected:enabled:hover:not(:focus):not(:active) .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-selected-hover-handle-color, var(--%NS%mat-sys-primary-container));
}
.mdc-switch--%NS%selected:enabled:focus:not(:active) .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-selected-focus-handle-color, var(--%NS%mat-sys-primary-container));
}
.mdc-switch--%NS%selected:enabled:active .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-selected-pressed-handle-color, var(--%NS%mat-sys-primary-container));
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--disabled.mdc-switch--%NS%selected:hover:not(:focus):not(:active) .mdc-switch__handle::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--disabled.mdc-switch--%NS%selected:focus:not(:active) .mdc-switch__handle::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--disabled.mdc-switch--%NS%selected:active .mdc-switch__handle::after, .mdc-switch--selected.mdc-switch--disabled .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-disabled-selected-handle-color, var(--%NS%mat-sys-surface));
}
.mdc-switch--%NS%unselected:enabled .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-unselected-handle-color, var(--%NS%mat-sys-outline));
}
.mdc-switch--%NS%unselected:enabled:hover:not(:focus):not(:active) .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-unselected-hover-handle-color, var(--%NS%mat-sys-on-surface-variant));
}
.mdc-switch--%NS%unselected:enabled:focus:not(:active) .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-unselected-focus-handle-color, var(--%NS%mat-sys-on-surface-variant));
}
.mdc-switch--%NS%unselected:enabled:active .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-unselected-pressed-handle-color, var(--%NS%mat-sys-on-surface-variant));
}
.mdc-switch--unselected.mdc-switch--disabled .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-disabled-unselected-handle-color, var(--%NS%mat-sys-on-surface));
}
.mdc-switch__handle::before {
  background: var(--%NS%mat-slide-toggle-handle-surface-color);
}

.mdc-switch__shadow {
  border-radius: inherit;
  bottom: 0;
  left: 0;
  position: absolute;
  right: 0;
  top: 0;
}
.mdc-switch:enabled .mdc-switch__shadow {
  box-shadow: var(--%NS%mat-slide-toggle-handle-elevation-shadow);
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:hover:not(:focus):not(:active) .mdc-switch__shadow, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:focus:not(:active) .mdc-switch__shadow, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:active .mdc-switch__shadow, .mdc-switch.mdc-switch--disabled .mdc-switch__shadow {
  box-shadow: var(--%NS%mat-slide-toggle-disabled-handle-elevation-shadow);
}

.mdc-switch__ripple {
  left: 50%;
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: -1;
  width: var(--%NS%mat-slide-toggle-state-layer-size, 40px);
  height: var(--%NS%mat-slide-toggle-state-layer-size, 40px);
}
.mdc-switch__ripple::after {
  content: "";
  opacity: 0;
}
.mdc-switch--disabled .mdc-switch__ripple::after {
  display: none;
}
.mat-mdc-slide-toggle-disabled-interactive .mdc-switch__ripple::after {
  display: block;
}
.mdc-switch:hover .mdc-switch__ripple::after {
  transition: 75ms opacity cubic-bezier(0, 0, 0.2, 1);
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:enabled:focus .mdc-switch__ripple::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:enabled:active .mdc-switch__ripple::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:enabled:hover:not(:focus) .mdc-switch__ripple::after, .mdc-switch--%NS%unselected:enabled:hover:not(:focus) .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-unselected-hover-state-layer-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-slide-toggle-unselected-hover-state-layer-opacity, var(--%NS%mat-sys-hover-state-layer-opacity));
}
.mdc-switch--%NS%unselected:enabled:focus .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-unselected-focus-state-layer-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-slide-toggle-unselected-focus-state-layer-opacity, var(--%NS%mat-sys-focus-state-layer-opacity));
}
.mdc-switch--%NS%unselected:enabled:active .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-unselected-pressed-state-layer-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-slide-toggle-unselected-pressed-state-layer-opacity, var(--%NS%mat-sys-pressed-state-layer-opacity));
  transition: opacity 75ms linear;
}
.mdc-switch--%NS%selected:enabled:hover:not(:focus) .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-selected-hover-state-layer-color, var(--%NS%mat-sys-primary));
  opacity: var(--%NS%mat-slide-toggle-selected-hover-state-layer-opacity, var(--%NS%mat-sys-hover-state-layer-opacity));
}
.mdc-switch--%NS%selected:enabled:focus .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-selected-focus-state-layer-color, var(--%NS%mat-sys-primary));
  opacity: var(--%NS%mat-slide-toggle-selected-focus-state-layer-opacity, var(--%NS%mat-sys-focus-state-layer-opacity));
}
.mdc-switch--%NS%selected:enabled:active .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-selected-pressed-state-layer-color, var(--%NS%mat-sys-primary));
  opacity: var(--%NS%mat-slide-toggle-selected-pressed-state-layer-opacity, var(--%NS%mat-sys-pressed-state-layer-opacity));
  transition: opacity 75ms linear;
}

.mdc-switch__icons {
  position: relative;
  height: 100%;
  width: 100%;
  z-index: 1;
  transform: translateZ(0);
}
.mdc-switch--disabled.mdc-switch--unselected .mdc-switch__icons {
  opacity: var(--%NS%mat-slide-toggle-disabled-unselected-icon-opacity, 0.38);
}
.mdc-switch--disabled.mdc-switch--selected .mdc-switch__icons {
  opacity: var(--%NS%mat-slide-toggle-disabled-selected-icon-opacity, 0.38);
}

.mdc-switch__icon {
  bottom: 0;
  left: 0;
  margin: auto;
  position: absolute;
  right: 0;
  top: 0;
  opacity: 0;
  transition: opacity 30ms 0ms cubic-bezier(0.4, 0, 1, 1);
}
.mdc-switch--unselected .mdc-switch__icon {
  width: var(--%NS%mat-slide-toggle-unselected-icon-size, 16px);
  height: var(--%NS%mat-slide-toggle-unselected-icon-size, 16px);
  fill: var(--%NS%mat-slide-toggle-unselected-icon-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch--unselected.mdc-switch--disabled .mdc-switch__icon {
  fill: var(--%NS%mat-slide-toggle-disabled-unselected-icon-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch--selected .mdc-switch__icon {
  width: var(--%NS%mat-slide-toggle-selected-icon-size, 16px);
  height: var(--%NS%mat-slide-toggle-selected-icon-size, 16px);
  fill: var(--%NS%mat-slide-toggle-selected-icon-color, var(--%NS%mat-sys-on-primary-container));
}
.mdc-switch--selected.mdc-switch--disabled .mdc-switch__icon {
  fill: var(--%NS%mat-slide-toggle-disabled-selected-icon-color, var(--%NS%mat-sys-on-surface));
}

.mdc-switch--selected .mdc-switch__icon--on,
.mdc-switch--unselected .mdc-switch__icon--off {
  opacity: 1;
  transition: opacity 45ms 30ms cubic-bezier(0, 0, 0.2, 1);
}

.mat-mdc-slide-toggle {
  -webkit-user-select: none;
  user-select: none;
  display: inline-block;
  -webkit-tap-highlight-color: transparent;
  outline: 0;
}
.mat-mdc-slide-toggle .mat-icon {
  min-height: fit-content;
  flex-shrink: 0;
}
.mat-mdc-slide-toggle .mat-mdc-slide-toggle-ripple,
.mat-mdc-slide-toggle .mdc-switch__ripple::after {
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.mat-mdc-slide-toggle .mat-mdc-slide-toggle-ripple:not(:empty),
.mat-mdc-slide-toggle .mdc-switch__ripple::after:not(:empty) {
  transform: translateZ(0);
}
.mat-mdc-slide-toggle.mat-mdc-slide-toggle-focused .mat-focus-indicator::before {
  content: "";
}
.mat-mdc-slide-toggle .mat-internal-form-field {
  color: var(--%NS%mat-slide-toggle-label-text-color, var(--%NS%mat-sys-on-surface));
  font-family: var(--%NS%mat-slide-toggle-label-text-font, var(--%NS%mat-sys-body-medium-font));
  line-height: var(--%NS%mat-slide-toggle-label-text-line-height, var(--%NS%mat-sys-body-medium-line-height));
  font-size: var(--%NS%mat-slide-toggle-label-text-size, var(--%NS%mat-sys-body-medium-size));
  letter-spacing: var(--%NS%mat-slide-toggle-label-text-tracking, var(--%NS%mat-sys-body-medium-tracking));
  font-weight: var(--%NS%mat-slide-toggle-label-text-weight, var(--%NS%mat-sys-body-medium-weight));
}
.mat-mdc-slide-toggle .mat-ripple-element {
  opacity: 0.12;
}
.mat-mdc-slide-toggle .mat-focus-indicator::before {
  border-radius: 50%;
}
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__handle-track,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__icon,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__handle::before,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__handle::after,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__track::before,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__track::after {
  transition: none;
}
.mat-mdc-slide-toggle .mdc-switch:enabled + .mdc-label {
  cursor: pointer;
}
.mat-mdc-slide-toggle .mdc-switch--disabled + label {
  color: var(--%NS%mat-slide-toggle-disabled-label-text-color, var(--%NS%mat-sys-on-surface));
}
.mat-mdc-slide-toggle label:empty {
  display: none;
}

.mat-slide-toggle-full-width {
  width: 100%;
}
.mat-slide-toggle-full-width .mat-internal-form-field {
  width: 100%;
  justify-content: space-between;
}
.mat-slide-toggle-full-width .mat-internal-form-field label {
  margin: 0;
  flex-grow: 1;
  text-align: end;
}
.mat-slide-toggle-full-width .mdc-form-field--align-end label {
  text-align: start;
}

.mat-mdc-slide-toggle-touch-target {
  position: absolute;
  top: 50%;
  left: 50%;
  height: var(--%NS%mat-slide-toggle-touch-target-size, 48px);
  width: 100%;
  transform: translate(-50%, -50%);
  display: var(--%NS%mat-slide-toggle-touch-target-display, block);
}
[dir=rtl] .mat-mdc-slide-toggle-touch-target {
  left: auto;
  right: 50%;
  transform: translate(50%, -50%);
}
`],encapsulation:2})})()}return a})();var Ue=(()=>{class a{static ɵfac=function(d){return new(d||a)};static ɵmod=Mt({type:a});static ɵinj=Ke({imports:[B,By]})}return a})();var at=a=>[`/events`,a];var j=(a,i)=>i.id;function it(a,i){a&1&&nm(0,`app-page-loader`,13)}function lt(a,i){if(a&1&&(Bs(0,`mat-option`,19),gC(1),Vl()),a&2){let e=i.$implicit;tm(`value`,e.id),AI(),Im(e.label)}}function dt(a,i){if(a&1&&(Bs(0,`mat-option`,19),gC(1),Vl()),a&2){let e=i.$implicit;tm(`value`,e.id),AI(),Im(e.nom)}}function st(a,i){a&1&&(Bs(0,`div`,22),gC(1,`Aucun événement trouvé avec ces filtres.`),Vl())}function ct(a,i){if(a&1&&(Bs(0,`article`,25)(1,`div`,26)(2,`span`,27),gC(3),Vl(),nm(4,`app-status-badge`,28),Vl(),Bs(5,`div`,29)(6,`div`,30),gC(7),Vl(),Bs(8,`h3`),gC(9),Vl(),Bs(10,`div`,31)(11,`mat-icon`),gC(12,`place`),Vl(),gC(13),Vl(),Bs(14,`div`,31)(15,`mat-icon`),gC(16,`groups`),Vl(),gC(17),Vl(),Bs(18,`div`,32)(19,`div`,33),nm(20,`div`,34),Vl(),Bs(21,`div`,35)(22,`span`),gC(23),Vl(),Bs(24,`a`,36),gC(25,` S'inscrire `),Vl()()()()()),a&2){let e=i.$implicit,d=i.$index,c=Uw(3);Rr(`list-row-card`,c.viewMode()===`list`),AI(),ql(`banner-`+d%4),AI(2),Im(c.categoryLabel(e.categoryId)),AI(),tm(`status`,e.statut||`OUVERT`),AI(3),Im(e.date),AI(2),Im(e.nom),AI(4),Zl(` `,e.lieu),AI(4),Zl(` `,c.clubName(e.clubId)),AI(3),gm(`width`,c.fillPercent(e),`%`),AI(3),_m(``,c.confirmedCount(e.id),` / `,e.maxParticipants??`∞`,` places`),AI(),tm(`routerLink`,CC(15,at,e.id))}}function rt(a,i){if(a&1&&(Bs(0,`div`),Ow(1,ct,26,17,`article`,24,j),Vl()),a&2){let e=Uw(2);ql(e.viewMode()===`grid`?`cards-grid`:`list-stack`),AI(),kw(e.filteredEvents())}}function ot(a,i){if(a&1){let e=Vw();Bs(0,`div`,14)(1,`aside`,15)(2,`div`,16)(3,`h3`),gC(4,`Filtres`),Vl(),Bs(5,`button`,17),am(`click`,function(){Wf(e);let c=Uw();return qf(c.resetFilters())}),gC(6,`Réinitialiser`),Vl()(),Bs(7,`mat-form-field`,18)(8,`mat-label`),gC(9,`Catégorie`),Vl(),Bs(10,`mat-select`,5),y_(),am(`ngModelChange`,function(c){Wf(e);let o=Uw();return qf(o.categoryId.set(c))}),Bs(11,`mat-option`,19),gC(12,`Toutes les catégories`),Vl(),Ow(13,lt,2,2,`mat-option`,19,j),Vl()(),Bs(15,`mat-form-field`,18)(16,`mat-label`),gC(17,`Club organisateur`),Vl(),Bs(18,`mat-select`,5),y_(),am(`ngModelChange`,function(c){Wf(e);let o=Uw();return qf(o.clubId.set(c))}),Bs(19,`mat-option`,19),gC(20,`Tous les clubs`),Vl(),Ow(21,dt,2,2,`mat-option`,19,j),Vl()(),Bs(23,`mat-form-field`,18)(24,`mat-label`),gC(25,`À partir du`),Vl(),Bs(26,`input`,20),y_(),am(`ngModelChange`,function(c){Wf(e);let o=Uw();return qf(o.dateFilter.set(c))}),Vl()(),Bs(27,`div`,21)(28,`span`),gC(29,`Uniquement places restantes`),Vl(),Bs(30,`mat-slide-toggle`,5),y_(),am(`ngModelChange`,function(c){Wf(e);let o=Uw();return qf(o.onlyAvailable.set(c))}),Vl()()(),Bs(31,`section`),Nw(32,st,2,0,`div`,22)(33,rt,3,2,`div`,23),Vl()()}if(a&2){let e=Uw();AI(10),tm(`ngModel`,e.categoryId()),D_(),AI(),tm(`value`,null),AI(2),kw(e.categories()),AI(5),tm(`ngModel`,e.clubId()),D_(),AI(),tm(`value`,null),AI(2),kw(e.clubs()),AI(5),tm(`ngModel`,e.dateFilter()),D_(),AI(4),tm(`ngModel`,e.onlyAvailable()),D_(),AI(2),xw(e.filteredEvents().length===0?32:33)}}var Ze=class a{route=h(Y);eventService=h(b);clubService=h(u);registrationService=h(l);loading=Et(!0);events=Et([]);categories=Et([]);clubs=Et([]);registrations=Et([]);search=Et(``);categoryId=Et(null);clubId=Et(null);dateFilter=Et(``);onlyAvailable=Et(!1);sortBy=Et(`date`);viewMode=Et(`grid`);filteredEvents=RC(()=>{let i=this.search().trim().toLowerCase(),e=this.categoryId(),d=this.clubId(),c=this.dateFilter(),o=this.onlyAvailable(),b=this.sortBy();return[...this.events().filter(m=>{let y=!i||m.nom?.toLowerCase().includes(i)||m.description?.toLowerCase().includes(i)||m.lieu?.toLowerCase().includes(i),Qe=e===null||m.categoryId===e,Ye=d===null||m.clubId===d,Je=!c||(m.date??``)>=c,Ke=!o||m.statut!==`CANCELLED`&&(!m.maxParticipants||this.confirmedCount(m.id)<m.maxParticipants);return y&&Qe&&Ye&&Je&&Ke})].sort((m,y)=>b===`name`?(m.nom??``).localeCompare(y.nom??``):b===`capacity`?(y.maxParticipants??0)-(m.maxParticipants??0):(m.date??``).localeCompare(y.date??``))});ngOnInit(){let i=this.route.snapshot.queryParamMap.get(`q`);i&&this.search.set(i),La({events:this.eventService.getAllEvents(),categories:this.eventService.getAllCategories().pipe($r(()=>Be([]))),clubs:this.clubService.getAllClubs().pipe($r(()=>Be([]))),registrations:this.registrationService.getAllRegistrations().pipe($r(()=>Be([])))}).subscribe({next:({events:e,categories:d,clubs:c,registrations:o})=>{this.events.set(e),this.categories.set(d),this.clubs.set(c),this.registrations.set(o),this.loading.set(!1)},error:()=>this.loading.set(!1)})}resetFilters(){this.search.set(``),this.categoryId.set(null),this.clubId.set(null),this.dateFilter.set(``),this.onlyAvailable.set(!1)}confirmedCount(i){return i?this.registrations().filter(e=>e.eventId===i&&e.status===`CONFIRMED`).length:0}fillPercent(i){let e=i.maxParticipants;return!e||e<=0?25:Math.min(100,Math.round(this.confirmedCount(i.id)/e*100))}categoryLabel(i){return i?this.categories().find(e=>e.id===i)?.label??`Cat. #${i}`:`Général`}clubName(i){return i?this.clubs().find(e=>e.id===i)?.nom??`Club #${i}`:`Campus`}static ɵfac=function(e){return new(e||a)};static ɵcmp=St({type:a,selectors:[[`app-events-list`]],decls:27,vars:8,consts:[[1,`page-container`],[1,`top-toolbar`],[1,`ce-card`,`top-search`],[`type`,`text`,`placeholder`,`Rechercher un événement, un club, un mot-clé...`,3,`ngModelChange`,`ngModel`],[`appearance`,`outline`,`subscriptSizing`,`dynamic`,1,`sort-select`],[3,`ngModelChange`,`ngModel`],[`value`,`date`],[`value`,`name`],[`value`,`capacity`],[1,`view-toggle`,`ce-card`],[`mat-icon-button`,``,`aria-label`,`Grille`,3,`click`],[`mat-icon-button`,``,`aria-label`,`Liste`,3,`click`],[1,`result-line`],[`label`,`Chargement du catalogue d'événements...`],[1,`catalog-layout`],[1,`ce-card`,`filters-sidebar`],[1,`filter-head`],[`mat-button`,``,`color`,`primary`,3,`click`],[`appearance`,`outline`,1,`full-width`],[3,`value`],[`matInput`,``,`type`,`date`,3,`ngModelChange`,`ngModel`],[1,`avail-row`],[1,`empty-state`],[3,`class`],[1,`ce-card`,`ev-card`,3,`list-row-card`],[1,`ce-card`,`ev-card`],[1,`ev-banner`],[1,`cat-badge`],[3,`status`],[1,`ev-body`],[1,`ev-date`],[1,`ev-meta`],[1,`progress-wrap`],[1,`progress-track`],[1,`progress-fill`],[1,`ev-foot`],[`mat-flat-button`,``,1,`ce-btn-gradient`,3,`routerLink`]],template:function(e,d){e&1&&(Bs(0,`div`,0)(1,`div`,1)(2,`div`,2)(3,`mat-icon`),gC(4,`search`),Vl(),Bs(5,`input`,3),y_(),am(`ngModelChange`,function(o){return d.search.set(o)}),Vl()(),Bs(6,`mat-form-field`,4)(7,`mat-label`),gC(8,`Trier par`),Vl(),Bs(9,`mat-select`,5),y_(),am(`ngModelChange`,function(o){return d.sortBy.set(o)}),Bs(10,`mat-option`,6),gC(11,`Date croissante`),Vl(),Bs(12,`mat-option`,7),gC(13,`Nom (A-Z)`),Vl(),Bs(14,`mat-option`,8),gC(15,`Capacité décroissante`),Vl()()(),Bs(16,`div`,9)(17,`button`,10),am(`click`,function(){return d.viewMode.set(`grid`)}),Bs(18,`mat-icon`),gC(19,`grid_view`),Vl()(),Bs(20,`button`,11),am(`click`,function(){return d.viewMode.set(`list`)}),Bs(21,`mat-icon`),gC(22,`view_list`),Vl()()()(),Bs(23,`div`,12),gC(24),Vl(),Nw(25,it,1,0,`app-page-loader`,13)(26,ot,34,7,`div`,14),Vl()),e&2&&(AI(5),tm(`ngModel`,d.search()),D_(),AI(4),tm(`ngModel`,d.sortBy()),D_(),AI(8),Rr(`active-v`,d.viewMode()===`grid`),AI(3),Rr(`active-v`,d.viewMode()===`list`),AI(4),Zl(``,d.filteredEvents().length,` événement(s) trouvé(s)`),AI(),xw(d.loading()?25:26))},dependencies:[Fn,$e,Mn,Qt,Ut,At,it$1,st$1,Me$1,Xt,tt$1,Wr,Kr,Za,zn,ke,Ue,B,c2,FT,F,d],styles:[`.top-toolbar[_ngcontent-%COMP%]{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:10px}.top-search[_ngcontent-%COMP%]{flex:1;min-width:240px;padding:12px 16px;display:flex;align-items:center;gap:10px;color:#64748b}.top-search[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]{width:100%;border:none;outline:none;background:transparent;font-size:.96rem;color:#0f172a}.sort-select[_ngcontent-%COMP%]{width:220px}.view-toggle[_ngcontent-%COMP%]{display:flex;padding:2px;border-radius:12px}.view-toggle[_ngcontent-%COMP%]   button.active-v[_ngcontent-%COMP%]{color:#c21875;background:#fce7f3}.result-line[_ngcontent-%COMP%]{font-size:.88rem;color:#64748b;margin-bottom:18px}.catalog-layout[_ngcontent-%COMP%]{display:grid;grid-template-columns:270px minmax(0,1fr);gap:24px;align-items:start}.filters-sidebar[_ngcontent-%COMP%]{padding:18px;position:sticky;top:90px}.filter-head[_ngcontent-%COMP%]{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.filter-head[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%]{margin:0;font-size:1.05rem}.avail-row[_ngcontent-%COMP%]{display:flex;align-items:center;justify-content:space-between;font-size:.86rem;color:#334155;padding-top:6px}.list-stack[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:16px}.ev-card[_ngcontent-%COMP%]{overflow:hidden;display:flex;flex-direction:column}.list-row-card[_ngcontent-%COMP%]{flex-direction:row}.list-row-card[_ngcontent-%COMP%]   .ev-banner[_ngcontent-%COMP%]{width:220px;height:auto;min-height:150px;flex-shrink:0}.ev-banner[_ngcontent-%COMP%]{height:110px;padding:14px;display:flex;justify-content:space-between;align-items:flex-start}.banner-0[_ngcontent-%COMP%]{background:linear-gradient(135deg,#c21875,#f05136)}.banner-1[_ngcontent-%COMP%]{background:linear-gradient(135deg,#2563eb,#7c3aed)}.banner-2[_ngcontent-%COMP%]{background:linear-gradient(135deg,#0d9488,#2563eb)}.banner-3[_ngcontent-%COMP%]{background:linear-gradient(135deg,#ea580c,#db2777)}.cat-badge[_ngcontent-%COMP%]{background:#fffffff0;color:#9d174d;padding:4px 10px;border-radius:999px;font-size:.74rem;font-weight:700}.ev-body[_ngcontent-%COMP%]{padding:18px;display:flex;flex-direction:column;gap:6px;flex:1}.ev-date[_ngcontent-%COMP%]{font-size:.78rem;font-weight:700;color:#c21875;text-transform:uppercase}.ev-body[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%]{margin:2px 0 4px;font-size:1.12rem;font-weight:700}.ev-meta[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;color:#64748b;font-size:.85rem}.ev-meta[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:17px;width:17px;height:17px}.progress-wrap[_ngcontent-%COMP%]{margin-top:auto;padding-top:12px}.progress-track[_ngcontent-%COMP%]{height:6px;border-radius:999px;background:#f1f5f9;overflow:hidden;margin-bottom:10px}.progress-fill[_ngcontent-%COMP%]{height:100%;border-radius:999px;background:var(--%NS%ce-gradient)}.ev-foot[_ngcontent-%COMP%]{display:flex;justify-content:space-between;align-items:center;font-size:.84rem;color:#475569;font-weight:600}@media(max-width:920px){.catalog-layout[_ngcontent-%COMP%]{grid-template-columns:1fr}.filters-sidebar[_ngcontent-%COMP%]{position:static}.list-row-card[_ngcontent-%COMP%]{flex-direction:column}.list-row-card[_ngcontent-%COMP%]   .ev-banner[_ngcontent-%COMP%]{width:100%;min-height:100px}}`]})};export{Ze as EventsListComponent};