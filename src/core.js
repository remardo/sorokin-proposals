export const MAX_ITEMS=100;
export const MAX_VARIANTS=3;
export const uid=()=>globalThis.crypto.randomUUID();
export const round=n=>Math.round((n+Number.EPSILON)*100)/100;
export const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:2}).format(n);
export function number(value){
 if(typeof value==='number')return Number.isFinite(value)?value:null;
 const text=String(value??'').trim().replace(/[\s\u00a0\u202f]/g,'').replace(',','.');
 if(!/^\d+(?:\.\d+)?$/.test(text))return null;
 const n=Number(text);return Number.isFinite(n)?n:null;
}
export function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function newItem(){return {id:uid(),name:'',description:'',unit:'шт.',quantity:1,price:0};}
export function newVariant(name='Основной вариант'){return {id:uid(),name,discount:0,taxMode:'none',taxRate:0,items:[newItem()]};}
export function newProject(){return {version:1,title:'Коммерческое предложение',number:'КП-001',date:localDate(),validUntil:'',sellerName:'',sellerDetails:'',sellerContact:'',clientName:'',clientDetails:'',intro:'',payment:'',delivery:'',logo:'',variants:[newVariant()]};}
export function demoProject(){const p=newProject();return {...p,title:'Оснащение рабочего кабинета',sellerName:'Мастерская «Линия»',sellerDetails:'Мебель для офисов и домашних кабинетов',sellerContact:'Менеджер: Анна, +7 900 000-00-00',clientName:'Компания «Север»',clientDetails:'Отдел закупок',intro:'Предлагаем два варианта мебели для кабинета. Стоимость и состав каждого варианта указаны отдельно.',payment:'Предоплата 50%. Остаток после согласования комплектации.',delivery:'Доставка в течение 10 рабочих дней после предоплаты. Монтаж включён.',variants:[{...newVariant('Рабочее место'),discount:5,items:[{...newItem(),name:'Стол рабочий',description:'Столешница 140 × 70 см, металлическое основание',quantity:2,price:18500},{...newItem(),name:'Кресло офисное',description:'Регулировка высоты и поясничная поддержка',quantity:2,price:12900}]},{...newVariant('Рабочее место с хранением'),items:[{...newItem(),name:'Стол рабочий',description:'Столешница 140 × 70 см',quantity:2,price:18500},{...newItem(),name:'Кресло офисное',quantity:2,price:12900},{...newItem(),name:'Тумба подкатная',description:'Три ящика с замком',quantity:2,price:6400}]}]};}
export function variantTotals(v){
 const lines=v.items.map(i=>({...i,amount:round((number(i.quantity)??0)*(number(i.price)??0))}));
 const subtotal=round(lines.reduce((s,i)=>s+i.amount,0));
 const discount=round(subtotal*(number(v.discount)??0)/100);
 const discounted=round(subtotal-discount);
 const rate=number(v.taxRate)??0;
 const tax=v.taxMode==='add'?round(discounted*rate/100):v.taxMode==='included'?round(discounted*rate/(100+rate)):0;
 const total=round(discounted+(v.taxMode==='add'?tax:0));
 return {lines,subtotal,discount,tax,total,net:round(total-tax)};
}
export function errorsFor(p){
 const errors=[];
 if(!String(p.title??'').trim())errors.push('Укажите название предложения.');
 if(!validDate(p.date))errors.push('Укажите корректную дату предложения.');
 if(p.validUntil&&(!validDate(p.validUntil)||p.validUntil<p.date))errors.push('Срок действия не может быть раньше даты предложения.');
 for(const [vi,v]of p.variants.entries()){
  if(!v.name.trim())errors.push(`Вариант ${vi+1}: укажите название.`);
  for(const key of ['discount','taxRate']){const n=number(v[key]);if(n===null||n<0||n>100)errors.push(`${v.name||'Вариант'}: ${key==='discount'?'скидка':'ставка налога'} должна быть от 0 до 100%.`);}
  if(!v.items.length)errors.push(`${v.name||'Вариант'}: добавьте хотя бы одну позицию.`);
  v.items.forEach((i,j)=>{if(!i.name.trim())errors.push(`${v.name||'Вариант'}, строка ${j+1}: укажите товар или услугу.`);const q=number(i.quantity),price=number(i.price);if(q===null||q<0.001||q>10000||Math.abs(q*1000-Math.round(q*1000))>0.0000001)errors.push(`${v.name||'Вариант'}, строка ${j+1}: количество от 0,001 до 10 000, до трёх знаков после запятой.`);if(price===null||price<0||price>100000000||Math.abs(price*100-Math.round(price*100))>0.00001)errors.push(`${v.name||'Вариант'}, строка ${j+1}: цена от 0 до 100 млн, до двух знаков после запятой.`);});
  if(variantTotals(v).total>1e12)errors.push(`${v.name||'Вариант'}: сумма превышает лимит 1 трлн рублей.`);
 }
 return errors;
}
export function validDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number(s.slice(0,4))<1900)return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;}
export function validateProject(raw,{draft=false}={}){
 if(!raw||typeof raw!=='object'||raw.version!==1||!Array.isArray(raw.variants)||raw.variants.length<1||raw.variants.length>MAX_VARIANTS)throw Error('Нужен JSON-проект «Предложение», версия 1, от одного до трёх вариантов.');
 const text=(v,max,label)=>{if(typeof v!=='string'||v.length>max)throw Error(`Некорректное поле: ${label}.`);return v;};
 const p={version:1};
 for(const key of ['title','number','date','validUntil','sellerName','sellerDetails','sellerContact','clientName','clientDetails','intro','payment','delivery'])p[key]=text(raw[key],['intro','payment','delivery','sellerDetails','clientDetails'].includes(key)?4000:300,key);
 p.logo=text(raw.logo,1500000,'логотип');
 if(p.logo&&!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.logo))throw Error('Логотип должен быть PNG, JPEG или WebP.');
 p.variants=raw.variants.map(v=>{
  if(!v||!Array.isArray(v.items)||v.items.length<(draft?0:1)||v.items.length>MAX_ITEMS)throw Error('В варианте должно быть от 1 до 100 позиций.');
  if(!['none','add','included'].includes(v.taxMode))throw Error('Некорректный режим налога.');
  return {id:uid(),name:text(v.name,100,'название варианта'),discount:v.discount,taxMode:v.taxMode,taxRate:v.taxRate,items:v.items.map(i=>{if(!i||typeof i!=='object')throw Error('Некорректная позиция.');return {id:uid(),name:text(i.name,200,'название позиции'),description:text(i.description,2000,'описание'),unit:text(i.unit,20,'единица'),quantity:i.quantity,price:i.price};})};
 });
 const draftNumber=x=>(typeof x==='number'&&Number.isFinite(x))||(typeof x==='string'&&x.length<=40);
 for(const v of p.variants){if(!draftNumber(v.discount)||!draftNumber(v.taxRate)||v.items.some(i=>!draftNumber(i.quantity)||!draftNumber(i.price)))throw Error('Некорректное числовое поле.');}
 if(draft)return p;
 const errors=errorsFor(p);if(errors.length)throw Error(errors[0]);
 p.variants.forEach(v=>{v.discount=number(v.discount);v.taxRate=number(v.taxRate);v.items.forEach(i=>{i.quantity=number(i.quantity);i.price=number(i.price);});});
 return p;
}
export function importedItems(rows,map){
 if(map.name===''||map.price==='')throw Error('Выберите колонки названия и цены.');
 const chosen=Object.values(map).filter(v=>v!=='');if(new Set(chosen).size!==chosen.length)throw Error('Для каждого поля выберите отдельную колонку.');
 if(!rows.length||rows.length>MAX_ITEMS)throw Error('Импортируйте от 1 до 100 позиций.');
 return rows.map((r,index)=>{const get=key=>map[key]===''?'':String(r[Number(map[key])]??'').trim();const item={id:uid(),name:get('name'),description:get('description'),unit:get('unit')||'шт.',quantity:map.quantity===''?1:number(get('quantity')),price:number(get('price'))};
 if(item.name.length>200||item.description.length>2000||item.unit.length>20)throw Error(`Строка ${index+2}: слишком длинное текстовое поле.`);
 const p=newProject();p.variants[0].items=[item];const errors=errorsFor(p);if(errors.length)throw Error(`Строка файла ${index+2}: ${errors[0]}`);return item;});
}
