// How a tree stands turned, for its model and its far picture alike (`t` = where it stands, w its height).
// Past the Forest's edge every tree shows its painted side to the lawn: the visitor meets it from there, and a lopsided pine whose picture was drawn from another side changed its outline as the model took over.
export const TA_TURN = 'float a=t.x*3.+t.z; if(t.x<-335.){ vec2 lawn=normalize(vec2(-215.,115.)-t.xz); a=atan(-lawn.x,lawn.y)+.3*sin(t.x*7.+t.z*3.); }';
