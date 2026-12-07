/** Ignores responses from superseded filters and unmounted views. */
export class LatestRequest {
 private sequence=0;
 start(){return ++this.sequence;}
 isCurrent(id:number){return id===this.sequence;}
 invalidate(){this.sequence++;}
}
