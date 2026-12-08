export function initials(name:string){return name.trim().split(/\s+/u).filter(Boolean).slice(0,2).map(x=>Array.from(x)[0]).join('').toLocaleUpperCase();}
