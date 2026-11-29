/* ICNF102 subnetting MCQ generators (copied from icnf102-subnet-mcq) plus a hint per question type.
   window.SubnetGen.make() returns one random question: {label, q, opts, answer, why, hint, type}. */
(function(){
  "use strict";
  /* ---------- math ---------- */
  function ipToInt(o){ return ((o[0]<<24)>>>0) + (o[1]<<16) + (o[2]<<8) + o[3]; }
  function intToIp(n){ n=n>>>0; return [(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255].join('.'); }
  function maskInt(p){ return p===0?0:((0xFFFFFFFF<<(32-p))>>>0); }
  function maskStr(p){ return intToIp(maskInt(p)); }
  function rnd(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function pick(a){ return a[rnd(0,a.length-1)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=rnd(0,i),t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function randIp(){
    var r=Math.random();
    if(r<.45) return [192,168,rnd(0,255),rnd(1,254)];
    if(r<.75) return [172,rnd(16,31),rnd(0,255),rnd(1,254)];
    return [10,rnd(0,255),rnd(0,255),rnd(1,254)];
  }
  function info(ipArr,p){
    var ip=ipToInt(ipArr), m=maskInt(p), net=(ip&m)>>>0, size=Math.pow(2,32-p), bc=(net+size-1)>>>0;
    var oct=Math.floor((p-1)/8), mo=(m>>>(24-8*oct))&255, block=256-mo;
    return {ip:ip,p:p,net:net,bc:bc,first:net+1,last:bc-1,size:size,hosts:size-2,oct:oct,mo:mo,block:block,
            ipo:(ip>>>(24-8*oct))&255, neto:(net>>>(24-8*oct))&255,
            hostBits:32-p, mask:maskStr(p)};
  }
  var ORD=["1st","2nd","3rd","4th"];
  function workings(f){
    return "/"+f.p+" = "+f.mask+". The interesting octet is the "+ORD[f.oct]+" (mask "+f.mo+"), so the block size is 256 − "+f.mo+" = "+f.block+". "
      +"The IP's "+ORD[f.oct]+" octet is "+f.ipo+"; the biggest multiple of "+f.block+" that fits is "+f.neto+", so the network is "+intToIp(f.net)+" and the broadcast is "+intToIp(f.bc)+".";
  }
  function hostBitsFor(n){ var h=2; while(Math.pow(2,h)-2<n) h++; return h; }

  /* options: correct first, then candidate wrongs; returns {opts,answer} */
  function build(correct,wrongs,filler){
    var seen={}; seen[correct]=1; var w=[];
    wrongs.concat(filler?filler():[]).forEach(function(x){ x=String(x); if(!seen[x]){ seen[x]=1; w.push(x); } });
    var guard=0;
    while(w.length<3 && guard++<50){ var x=String(filler?pick(filler()):""); if(x && !seen[x]){ seen[x]=1; w.push(x); } }
    w=shuffle(w).slice(0,3);
    var opts=shuffle([String(correct)].concat(w));
    return {opts:opts, answer:opts.indexOf(String(correct))};
  }
  function numFiller(c){ return function(){ return [c+1,c-1,c*2,Math.round(c/2),c+2,c-2].filter(function(x){return x>0;}); }; }

  /* ---------- question types ---------- */
  var CATS={
    find:"Network, broadcast and hosts in a subnet",
    pm:"Prefix and mask conversions",
    size:"Sizing: hosts, subnets and bits",
    same:"Same subnet and valid hosts"
  };
  var T={};

  T.network=function(){
    var p=rnd(17,29), ip=randIp(), f=info(ip,p), s=ip.join('.')+"/"+p;
    var b=build(intToIp(f.net),[intToIp(f.net+f.block*Math.pow(2,24-8*f.oct)),intToIp(f.net-f.block*Math.pow(2,24-8*f.oct)),intToIp(f.bc),intToIp(f.first),ip.join('.')],function(){return [intToIp(f.net+rnd(1,6))];});
    return {cat:"find",label:"Given IP + prefix → network address",q:"What is the <b>network address</b> of the host <b class='mono'>"+s+"</b>?",b:b,why:workings(f)};
  };
  T.broadcast=function(){
    var p=rnd(17,29), ip=randIp(), f=info(ip,p), s=ip.join('.')+"/"+p, st=Math.pow(2,24-8*f.oct);
    var b=build(intToIp(f.bc),[intToIp(f.net),intToIp(f.bc+f.block*st),intToIp(f.bc-f.block*st),intToIp(f.last),intToIp(f.bc+1)],function(){return [intToIp(f.bc-rnd(2,5))];});
    return {cat:"find",label:"Given IP + prefix → broadcast address",q:"What is the <b>broadcast address</b> of the subnet that <b class='mono'>"+s+"</b> belongs to?",b:b,why:workings(f)+" Broadcast = network + "+f.block+" − 1 in that octet."};
  };
  T.firstlast=function(){
    var p=rnd(18,29), ip=randIp(), f=info(ip,p), s=ip.join('.')+"/"+p, first=Math.random()<.5;
    var c=first?f.first:f.last;
    var b=build(intToIp(c),[intToIp(f.net),intToIp(f.bc),intToIp(first?f.last:f.first),intToIp(first?f.first+1:f.last-1)],function(){return [intToIp(c+rnd(2,5))];});
    return {cat:"find",label:"Given IP + prefix → first / last usable host",q:"What is the <b>"+(first?"first":"last")+" usable host address</b> in the subnet of <b class='mono'>"+s+"</b>?",b:b,
      why:workings(f)+(first?" First usable = network + 1 = ":" Last usable = broadcast − 1 = ")+intToIp(c)+"."};
  };
  T.hostsFromPrefix=function(){
    var p=rnd(17,30), f=info([10,0,0,1],p), h=f.hostBits;
    var b=build(f.hosts,[Math.pow(2,h),Math.pow(2,h)-1,Math.pow(2,h+1)-2,Math.pow(2,h-1)-2,Math.pow(2,h)+2],numFiller(f.hosts));
    return {cat:"size",label:"Given prefix only → usable hosts",q:"How many <b>usable host addresses</b> does a <b class='mono'>/"+p+"</b> subnet provide?",b:b,
      why:"Host bits = 32 − "+p+" = "+h+". Usable hosts = 2^"+h+" − 2 = "+f.hosts+". The −2 removes the network and broadcast addresses."};
  };
  T.prefixToMask=function(){
    var p=rnd(9,30), c=maskStr(p);
    var b=build(c,[maskStr(p+1),maskStr(p-1),maskStr(p+2),maskStr(Math.max(1,p-2))],function(){return [maskStr(rnd(9,30))];});
    return {cat:"pm",label:"Given prefix only → subnet mask",q:"Which subnet mask matches the prefix <b class='mono'>/"+p+"</b>?",b:b,
      why:"/"+p+" means "+p+" one-bits: "+Math.floor(p/8)+" full octet"+(Math.floor(p/8)===1?"":"s")+" of 255"+(p%8?", then "+(p%8)+" extra bit"+(p%8>1?"s":"")+" = "+(256-Math.pow(2,8-p%8))+" in the next octet":"")+". Mask = "+c+"."};
  };
  T.maskToPrefix=function(){
    var p=rnd(9,30), m=maskStr(p), withIp=Math.random()<.5, ip=randIp();
    var b=build("/"+p,["/"+(p+1),"/"+(p-1),"/"+(p+2),"/"+(p-2)],function(){return ["/"+rnd(9,30)];});
    return {cat:"pm",label:withIp?"Given IP + mask → prefix":"Given mask only → prefix",
      q:withIp?"A host has the address <b class='mono'>"+ip.join('.')+"</b> and the mask <b class='mono'>"+m+"</b>. What is its <b>prefix length</b>?":"What is the <b>prefix length</b> of the mask <b class='mono'>"+m+"</b>?",b:b,
      why:"Count the one-bits in the mask: "+m+" has "+p+" ones, so the prefix is /"+p+"."+(withIp?" The IP address itself does not change the prefix.":"")};
  };
  T.prefixFromNetBc=function(){
    var p=rnd(18,29), ip=randIp(), f=info(ip,p);
    var b=build("/"+p,["/"+(p+1),"/"+(p-1),"/"+(p+2),"/"+(p-2)]);
    return {cat:"pm",label:"Given IP + network + broadcast → prefix",
      q:"The host <b class='mono'>"+intToIp(f.ip)+"</b> is in a subnet whose network address is <b class='mono'>"+intToIp(f.net)+"</b> and whose broadcast address is <b class='mono'>"+intToIp(f.bc)+"</b>. What is the <b>prefix length</b>?",b:b,
      why:"The block runs from "+intToIp(f.net)+" to "+intToIp(f.bc)+", which is "+f.size+" addresses = 2^"+f.hostBits+". So there are "+f.hostBits+" host bits and the prefix is 32 − "+f.hostBits+" = /"+p+"."};
  };
  T.prefixFromHosts=function(){
    var n=pick([rnd(2,6),rnd(7,14),rnd(15,30),rnd(31,62),rnd(63,126),rnd(127,254),rnd(255,500),rnd(500,2000)]);
    var h=hostBitsFor(n), p=32-h, ip=randIp();
    var b=build("/"+p,["/"+(p+1),"/"+(p-1),"/"+(p+2),"/"+(p-2)]);
    return {cat:"size",label:"Given IP + hosts needed → prefix",
      q:"The network <b class='mono'>"+ip.join('.')+"</b> must be subnetted so that each subnet holds at least <b>"+n+" hosts</b>. Which is the <b>longest prefix</b> (smallest subnet) that still fits?",b:b,
      why:"Find the smallest host bits h where 2^h − 2 ≥ "+n+": h = "+h+" gives "+(Math.pow(2,h)-2)+" usable hosts"+(h>2?" (h = "+(h-1)+" gives only "+(Math.pow(2,h-1)-2)+", too few)":"")+". Prefix = 32 − "+h+" = /"+p+"."};
  };
  T.maskFromHosts=function(){
    var n=pick([rnd(2,6),rnd(7,14),rnd(15,30),rnd(31,62),rnd(63,126),rnd(127,254)]);
    var h=hostBitsFor(n), p=32-h;
    var b=build(maskStr(p),[maskStr(p+1),maskStr(p-1),maskStr(p+2),maskStr(p-2)]);
    return {cat:"size",label:"Given hosts needed → subnet mask",q:"Which <b>subnet mask</b> gives the smallest subnet that holds at least <b>"+n+" hosts</b>?",b:b,
      why:"2^"+h+" − 2 = "+(Math.pow(2,h)-2)+" ≥ "+n+" (and one bit fewer is too small), so h = "+h+", prefix /"+p+", mask "+maskStr(p)+"."};
  };
  T.bitsFromSubnets=function(){
    var cls=pick([[24,[192,168,rnd(0,255),0]],[16,[172,rnd(16,31),0,0]],[8,[10,0,0,0]]]);
    var n=rnd(3,60), bits=0; while(Math.pow(2,bits)<n) bits++;
    var ask=pick(["bits","prefix","mask"]);
    var base=cls[1].join('.')+"/"+cls[0], np=cls[0]+bits;
    var q,c,w,label;
    if(ask==="bits"){ c=bits; w=[bits+1,bits-1,bits+2,Math.max(1,bits-2)]; q="How many bits must be <b>borrowed</b> from <b class='mono'>"+base+"</b> to create at least <b>"+n+" subnets</b>?"; label="Given network + subnets needed → bits borrowed"; }
    else if(ask==="prefix"){ c="/"+np; w=["/"+(np+1),"/"+(np-1),"/"+(np+2),"/"+(np-2)]; q="<b class='mono'>"+base+"</b> is split into at least <b>"+n+" equal subnets</b>. What is the <b>new prefix</b>?"; label="Given network + subnets needed → new prefix"; }
    else { c=maskStr(np); w=[maskStr(np+1),maskStr(np-1),maskStr(np+2),maskStr(np-2)]; q="<b class='mono'>"+base+"</b> is split into at least <b>"+n+" equal subnets</b>. What is the new <b>subnet mask</b>?"; label="Given network + subnets needed → new mask"; }
    return {cat:"size",label:label,q:q,b:build(c,w),
      why:"Smallest n with 2^n ≥ "+n+": n = "+bits+" (2^"+bits+" = "+Math.pow(2,bits)+(bits>1?", but 2^"+(bits-1)+" = "+Math.pow(2,bits-1)+" is too few":"")+"). New prefix = "+cls[0]+" + "+bits+" = /"+np+" = "+maskStr(np)+"."};
  };
  T.newPrefixAddr=function(){
    var cls=pick([[24,[192,168,rnd(0,255),0]],[24,[192,168,rnd(0,255),0]],[16,[172,rnd(16,31),0,0]],[8,[10,0,0,0]]]);
    var avail=Math.min(8,30-cls[0]), n=rnd(1,avail), lo=Math.pow(2,n-1)+1, subs=rnd(lo,Math.pow(2,n)), np=cls[0]+n;
    var addr=cls[1].join('.'), withHosts=Math.random()<.5, hosts=Math.pow(2,32-np)-2, need=Math.max(2,Math.floor(hosts/2)+rnd(0,Math.max(0,Math.floor(hosts/2)-1)));
    var q="You must subnet the address <b class='mono'>"+addr+"</b> into <b>"+subs+" subnets</b>"+(withHosts?", each holding at least <b>"+need+" hosts</b>":"")+". What will the <b>new prefix</b> be?";
    return {cat:"size",label:"Given address + subnets needed → new prefix (classic)",q:q,b:build("/"+np,["/"+(np+1),"/"+(np-1),"/"+(np+2),"/"+(np-2),"/"+cls[0]]),
      why:addr+" starts with "+cls[1][0]+", so it is Class "+(cls[0]===8?"A":cls[0]===16?"B":"C")+" with default prefix /"+cls[0]+". Smallest n with 2^n ≥ "+subs+" is "+n+", so new prefix = "+cls[0]+" + "+n+" = /"+np+"."+(withHosts?" Check the hosts fit: 2^"+(32-np)+" − 2 = "+hosts+" ≥ "+need+".":"")};
  };
  T.subnetsFromPrefix=function(){
    var cls=pick([[24,[192,168,rnd(0,255),0]],[16,[172,rnd(16,31),0,0]],[8,[10,0,0,0]]]);
    var n=rnd(1,Math.min(7,28-cls[0])), np=cls[0]+n, base=cls[1].join('.')+"/"+cls[0];
    var askSub=Math.random()<.5, subs=Math.pow(2,n), hosts=Math.pow(2,32-np)-2;
    var c=askSub?subs:hosts, w=askSub?[subs*2,subs/2,subs-1,subs+1,n]:[hosts+2,hosts+1,hosts*2+2,Math.pow(2,32-np+1)-2,Math.pow(2,32-np-1)-2];
    return {cat:"size",label:askSub?"Given network + new prefix → number of subnets":"Given network + new prefix → hosts per subnet",
      q:"<b class='mono'>"+base+"</b> is subnetted with the new prefix <b class='mono'>/"+np+"</b>. "+(askSub?"How many <b>subnets</b> does this create?":"How many <b>usable hosts</b> does each subnet have?"),
      b:build(c,w.filter(function(x){return x>0;}),numFiller(c)),
      why:"Bits borrowed = "+np+" − "+cls[0]+" = "+n+", so subnets = 2^"+n+" = "+subs+". Host bits = 32 − "+np+" = "+(32-np)+", so usable hosts = 2^"+(32-np)+" − 2 = "+hosts+"."};
  };
  T.defaultMask=function(){
    var cls=pick([["A",8,rnd(1,126)],["B",16,rnd(128,191)],["C",24,rnd(192,223)]]);
    var ip=[cls[2],rnd(0,255),rnd(0,255),rnd(1,254)];
    var b=build("/"+cls[1],["/8","/16","/24","/32","/28"]);
    return {cat:"pm",label:"Given IP only → default (classful) prefix",q:"What is the <b>default classful prefix</b> of the address <b class='mono'>"+ip.join('.')+"</b>?",b:b,
      why:"The first octet is "+cls[2]+", which is Class "+cls[0]+" (A: 1–127, B: 128–191, C: 192–223). Class "+cls[0]+" default mask = "+maskStr(cls[1])+" = /"+cls[1]+"."};
  };
  T.sameSubnet=function(){
    var p=rnd(20,29), ip=randIp(), f=info(ip,p), st=Math.pow(2,24-8*f.oct);
    function inSub(x){ return ((x&maskInt(p))>>>0)===f.net; }
    var good=f.net+rnd(1,f.size-2); if(good===f.ip) good=f.net+1+((good-f.net)%(f.size-2));
    var wrong=[f.bc+rnd(1,3), f.net-rnd(1,3), f.bc+f.block*st-rnd(1,3), f.net-f.block*st+rnd(1,3)].filter(function(x){return !inSub(x)&&x>0;});
    var b=build(intToIp(good),wrong.map(intToIp),function(){return [intToIp(f.bc+rnd(4,9)),intToIp(f.net-rnd(4,9))];});
    return {cat:"same",label:"Given IP + prefix → which host is in the same subnet",
      q:"Which of these hosts is in the <b>same subnet</b> as <b class='mono'>"+ip.join('.')+"/"+p+"</b>?",b:b,
      why:workings(f)+" So the subnet spans "+intToIp(f.net)+" – "+intToIp(f.bc)+", and only "+intToIp(good)+" falls inside."};
  };
  T.validHost=function(){
    var p=rnd(20,29), ip=randIp(), f=info(ip,p), st=Math.pow(2,24-8*f.oct), net=intToIp(f.net)+"/"+p;
    var good=f.net+rnd(2,f.size-2);
    var b=build(intToIp(good),[intToIp(f.net),intToIp(f.bc),intToIp(f.bc+1),intToIp(f.net-1)],function(){return [intToIp(f.bc+rnd(2,5)),intToIp(f.net-rnd(2,5))];});
    return {cat:"same",label:"Given network + prefix → which address is a valid host",
      q:"Which of these is a <b>valid host address</b> in the subnet <b class='mono'>"+net+"</b>?",b:b,
      why:"The subnet runs from network "+intToIp(f.net)+" to broadcast "+intToIp(f.bc)+". Neither of those two can be given to a host, and anything outside the range belongs to another subnet. Valid hosts are "+intToIp(f.first)+" – "+intToIp(f.last)+"."};
  };

  var ORDER=Object.keys(T).concat(["newPrefixAddr","newPrefixAddr","newPrefixAddr"]);

  /* hints: the method to use, never the answer */
  var HINTS={
    network:"Find the block size: 256 minus the mask value in the octet that is not 255 or 0. The network is the biggest multiple of the block size that is not more than the IP's number in that octet; octets after it become 0.",
    broadcast:"First find the network (biggest multiple of the block size). The broadcast is the last address before the next network: network + block size − 1.",
    firstlast:"Find the network and the broadcast first. First usable = network + 1; last usable = broadcast − 1.",
    hostsFromPrefix:"Host bits = 32 − prefix. Usable hosts = 2 to the power of the host bits, minus 2 (network and broadcast can't be used).",
    prefixToMask:"Write that many 1s across four groups of 8. A full group of 1s is 255; for a partly-filled group add the slot values 128, 64, 32, 16, 8, 4, 2, 1 under the 1s.",
    maskToPrefix:"Count the 1-bits in the mask: 255 = 8, 254 = 7, 252 = 6, 248 = 5, 240 = 4, 224 = 3, 192 = 2, 128 = 1, 0 = 0. The IP address does not change the prefix.",
    prefixFromNetBc:"Count the addresses from the network to the broadcast, inclusive. That count is 2 to the power of the host bits; prefix = 32 − host bits.",
    prefixFromHosts:"Find the smallest host bits h where 2^h − 2 is at least the hosts needed (2, 6, 14, 30, 62, 126, 254 …). Prefix = 32 − h.",
    maskFromHosts:"Find the smallest host bits h where 2^h − 2 is at least the hosts needed, prefix = 32 − h, then turn that prefix into a mask.",
    bitsFromSubnets:"Find the smallest n where 2^n is at least the number of subnets (2, 4, 8, 16, 32, 64 …). New prefix = the class default (A /8, B /16, C /24) + n.",
    newPrefixAddr:"No prefix is given, so use the class: first octet 1–127 is A (/8), 128–191 is B (/16), 192–223 is C (/24). Then add the smallest n where 2^n is at least the subnets needed.",
    subnetsFromPrefix:"Bits borrowed = new prefix − default prefix; subnets = 2^borrowed. Hosts per subnet = 2^(32 − new prefix) − 2.",
    defaultMask:"Look only at the first octet: 1–127 Class A (/8), 128–191 Class B (/16), 192–223 Class C (/24).",
    sameSubnet:"Work out the network and broadcast of the given host's subnet. Only one option falls between them.",
    validHost:"A valid host address is strictly between the network address and the broadcast address of this subnet."
  };
  window.SubnetGen = { T:T, ORDER:ORDER, CATS:CATS, HINTS:HINTS,
    make:function(){ var k=pick(ORDER), x=T[k](); return { type:k, label:x.label, q:x.q, opts:x.b.opts, answer:x.b.answer, why:x.why, hint:HINTS[k] }; } };
})();
