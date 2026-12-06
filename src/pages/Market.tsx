import React,{useState} from 'react'
import {State,format,purchase,refundPurchase} from '../bank'
import {products} from '../content'
import {useTranslate} from '../i18n-react'
import {Icon} from '../icons'
import {Title} from '../components/ui'

const key=()=>crypto.randomUUID()
type Receipt={id:string;name:string;price:number}

export function Market({s,apply,setModal}:{s:State;apply:(fn:(v:State)=>State,msg:string)=>State|null;setModal:(v:React.ReactNode)=>void}){
 const tr=useTranslate()
 const[receipt,setReceipt]=useState<Receipt|null>(null)
 const returned=new Set(s.transactions.filter(tx=>tx.type==='Refund').map(tx=>tx.relatedReference))
 const purchases=s.transactions.filter(tx=>tx.type==='Virtual Purchase'&&!returned.has(tx.id))
 const returnItem=(id:string)=>{
  if(apply(v=>refundPurchase(v,id,key()),'Virtual purchase returned. Coins are back in your wallet.'))setReceipt(null)
 }
 return <>
  <Title title={tr('KidMarket')} sub={tr('A fictional store for practicing thoughtful choices. Nothing here is shipped or paid for with real money.')}/>
  <div className="market-banner"><div><h2>{tr('Spend with a plan')}</h2><p>{tr('Every choice has a tradeoff. You decide what matters.')}</p></div><strong>{tr('Wallet: ')}{format(s.available)}</strong></div>
  <div className="market-grid">{products.map(p=><section className="product panel" key={p.id}>
   <img className="product-art" src={`/market/${p.id}.webp`} alt="" width={512} height={512} loading="lazy"/>
   <span className="category">{tr(p.category)}</span><h2>{tr(p.name)}</h2>
   <div className="product-bottom"><strong>{format(p.price)}</strong><button className="button dark" onClick={()=>{
    const requestKey=key()
    setModal(<PurchaseForm item={p} balance={s.available} onCancel={()=>setModal(null)} onConfirm={()=>{
     const updated=apply(v=>purchase(v,p,requestKey),'Virtual purchase complete. Your wallet was updated.')
     if(updated){const tx=updated.transactions.find(t=>t.key===requestKey);if(tx)setReceipt({id:tx.id,name:p.name,price:p.price})}
    }}/>)
   }}>{tr('Choose')} <Icon name="forward"/></button></div>
   {receipt?.name===p.name&&<div className="notice market-receipt" role="status">
    <span>{tr('Receipt: ')}{tr(receipt.name)} · {format(receipt.price)}. {tr('This was a virtual purchase.')}</span>
    <button className="text-button" onClick={()=>returnItem(receipt.id)}>{tr('Return purchase')}</button>
    <button onClick={()=>setReceipt(null)} aria-label={tr('Dismiss message')}><Icon name="close"/></button>
   </div>}
  </section>)}</div>
  <section className="panel market-shelf"><h2>{tr('My items')}</h2>
   {purchases.length===0?<p>{tr('No items yet.')}</p>:<div className="market-shelf-list">{purchases.map(tx=>{
    const item=products.find(p=>p.id===tx.relatedReference)
    return <div className="market-shelf-item" key={tx.id}><span>{item?tr(item.name):tr('Virtual item')} · {format(tx.amount)}</span><button className="button outline" onClick={()=>returnItem(tx.id)}>{tr('Return purchase')}</button></div>
   })}</div>}
  </section>
 </>
}

function PurchaseForm({item,balance,onCancel,onConfirm}:{item:typeof products[number];balance:number;onCancel:()=>void;onConfirm:()=>void}){
 const tr=useTranslate()
 const[reflection,setReflection]=useState('')
 return <>
  <img className="modal-product" src={`/market/${item.id}.webp`} alt="" width={512} height={512}/>
  <h2>{tr('Choose')}: {tr(item.name)}?</h2><p>{tr('This is a fictional item. No real purchase will happen.')}</p>
  <div className="receipt-preview"><span>{tr('Price')}</span><strong>{format(item.price)}</strong><span>{tr('Wallet now')}</span><strong>{format(balance)}</strong><span>{tr('Wallet after')}</span><strong>{balance>=item.price?format(balance-item.price):tr('Not enough coins')}</strong></div>
  <fieldset><legend>{tr('Optional reflection: is this a need or a want for you?')}</legend><div className="choice-row">{['Need','Want','Not sure'].map(x=><button key={x} className={reflection===x?'selected':''} aria-pressed={reflection===x} onClick={()=>setReflection(x)}>{tr(x)}</button>)}</div></fieldset>
  <div className="modal-actions"><button className="button outline" onClick={onCancel}>{tr('Cancel')}</button><button className="button dark" disabled={balance<item.price} onClick={onConfirm}>{tr('Confirm virtual purchase')}</button></div>
  {balance<item.price&&<p className="form-help">{tr('Your wallet has fewer coins than this item costs.')}</p>}
 </>
}
