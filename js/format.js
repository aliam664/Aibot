/* Shared presentation helpers. The cached formatter avoids repeated allocation. */
(function(root){
'use strict';
const formatter=new Intl.NumberFormat('fa-IR');
function number(value){return formatter.format(value)}
function normalize(value){return value.replace(/[۰-۹٠-٩]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.includes(c)?'۰۱۲۳۴۵۶۷۸۹'.indexOf(c):'٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/\D/g,'').slice(0,4)}
const api={number,normalize};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Format=api;
})(typeof globalThis!=='undefined'?globalThis:this);
