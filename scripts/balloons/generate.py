"""Original foil balloon meshes. Python: numpy scipy scikit-image.
Run python scripts/balloons/generate.py, then blender -b -t 2 -P scripts/balloons/export.py.
The implicit elliptical pressure envelope joins the six into one continuous shell.
No fonts, downloaded models or SVGs are used.
"""
import json, math
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
from skimage.measure import marching_cubes, find_contours
OUT=Path('/tmp/360-balloon-meshes.json')

def bezier(a,b,c,d,n=120):
    t=np.linspace(0,1,n)[:,None]
    return (1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d

def curve(parts):
    return np.concatenate([bezier(*[np.array(p) for p in seg]) for seg in parts])

three=curve([
    [(-.50, .98),(-.05,1.37),(.70,1.28),(.68,.70)],
    [(.68,.70),(.66,.31),(.18,.10),(-.08,.10)],
    [(-.08,.10),(.30,.12),(.81,-.06),(.74,-.60)],
    [(.74,-.60),(.67,-1.22),(-.13,-1.40),(-.58,-.99)],
])
six=curve([
    [(.48,1.26),(-.16,1.20),(-.66,.62),(-.67,-.25)],
    [(-.67,-.25),(-.74,-1.52),(.80,-1.50),(.74,-.53)],
    [(.74,-.53),(.69,.35),(-.70,.27),(-.67,-.45)],
])
a=np.linspace(0,2*np.pi,600)
zero=np.stack([.68*np.cos(a),1.15*np.sin(a)],axis=1)
degree=np.stack([.28*np.cos(a),.28*np.sin(a)],axis=1)
result=[]
for i,(name,path,width,depth) in enumerate([('three',three,.31,.285),('six',six,.31,.29),('zero',zero,.32,.30),('degree',degree,.125,.115)]):
    # Uniform arc-length sampling gives evenly spaced folds around each weld.
    lengths=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]
    path=np.stack([np.interp(np.linspace(0,lengths[-1],1500), lengths, path[:,j]) for j in (0,1)],1)
    step=.012 if i<3 else .007
    lo=path.min(axis=0)-width-.06; hi=path.max(axis=0)+width+.06
    x=np.arange(lo[0],hi[0],step); y=np.arange(lo[1],hi[1],step); z=np.arange(-depth-.06,depth+.06,step)
    xx,yy=np.meshgrid(x,y,indexing='ij')
    tree=cKDTree(path); dist,idx=tree.query(np.stack([xx.ravel(),yy.ravel()],1))
    dist=dist.reshape(xx.shape); idx=idx.reshape(xx.shape)
    # Long, shallow ripples and fine compressed folds, mostly close to welded edges.
    phase=idx/len(path)*np.pi*2
    radius=width*(1+.007*np.sin(phase*9+.7)+.003*np.sin(phase*23))
    field=(dist[:,:,None]/radius[:,:,None])**2+(z[None,None,:]/depth)**2-1
    verts,faces,_,_=marching_cubes(field.astype('float32'),0,spacing=(step,step,step))
    verts+=np.array([x[0],y[0],z[0]])
    dd,ii=tree.query(verts[:,:2]); q=path[ii]
    tangent=np.gradient(path,axis=0)[ii]
    shift=np.sum((verts[:,:2]-q)*tangent,axis=1)/np.maximum(np.sum(tangent*tangent,axis=1),1e-10)
    arc=(ii+np.clip(shift,-.5,.5))/len(path)*np.pi*2
    normal=verts[:,:2]-q
    normal/=np.maximum(np.linalg.norm(normal,axis=1)[:,None],1e-6)
    side=np.abs(verts[:,2])/depth
    # Fine, narrow puckers pulled inward from the seam; the central face stays taut.
    fold=np.maximum(0,np.cos(arc*51+1.6*np.sin(arc*7)+.7*np.sin(arc*19)+side*2))**18
    crease=-.007*fold*(.55+.45*np.sin(arc*13+1)**2)*np.exp(-((side-.53)/.32)**2)
    crease+=.0015*np.sin(arc*13+side*8)*np.sin(side*np.pi)
    verts[:,2]+=np.sign(verts[:,2])*crease
    verts[:,:2]+=normal*(crease*.2)[:,None]
    contours=find_contours((dist-radius).T,0)
    seams=[]
    for contour in contours:
        pts=np.stack([x[0]+contour[:,1]*step,y[0]+contour[:,0]*step,np.zeros(len(contour))],1)
        pts=gaussian_filter1d(pts,1.3,axis=0,mode='wrap')
        seams.append(pts[::2].tolist())
    result.append(dict(name=name,vertices=verts.tolist(),faces=faces.tolist(),seams=seams))
    print(name,len(verts),len(faces),flush=True)
OUT.write_text(json.dumps(result))
print(OUT)
