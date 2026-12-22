#!/usr/bin/env python3
"""Build data/country-geo.json: simplified country polygons for on-device
visitor-country detection (no external service, location never leaves device).
Source: datasets/geo-countries GeoJSON (Natural Earth based).
Format v2: polys rings are flat centidegree deltas [lng,lat,dlng,dlat,...];
points are [[lat,lng,radiusKm],...] zones checked before polygons
(enclaves/tiny islands). Hand supplements cover territories the source
truncates/drops: northern Cyprus, northern Somalia, Maldives chain, and
Palestine incl. Jerusalem (no "il" entry is ever emitted).
Detection (js/app.js): point zones -> polygon containment -> nearest
border within 25 km (coasts/islands clipped by simplification).
"""
import json, math, os, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson"
SUPP = {'cy': [[32.25, 35.02], [32.9, 35.18], [33.32, 35.36], [33.95, 35.55], [34.62, 35.72], [34.35, 35.35], [34.08, 34.94], [33.95, 35.1], [33.6, 35.05], [33.0, 35.12], [32.5, 35.08], [32.25, 35.02]], 'so': [[43.28, 11.42], [44.2, 11.05], [45.05, 10.55], [46.2, 10.85], [47.15, 11.02], [48.25, 11.22], [49.25, 11.32], [49.3, 10.75], [48.65, 9.1], [47.2, 8.92], [45.6, 8.95], [44.25, 9.18], [43.38, 9.56], [42.85, 10.85], [43.28, 11.42]], 'mv': [[72.55, 7.18], [73.55, 7.05], [73.92, 6.6], [73.88, 5.2], [73.8, 4.55], [73.66, 3.2], [73.58, 1.6], [73.55, 0.2], [73.38, -0.88], [72.95, -0.85], [72.78, 0.6], [72.55, 2.2], [72.45, 3.9], [72.6, 5.6], [72.55, 7.18]]}
POINTS = {'va': [[41.9022, 12.4539, 1.2]], 'mc': [[43.7384, 7.4246, 2.5]], 'sm': [[43.9421, 12.4578, 5]], 'li': [[47.166, 9.51, 10]], 'kn': [[17.3, -62.72, 28]], 'mh': [[7.12, 171.27, 55], [8.72, 167.73, 40]], 'nr': [[-0.52, 166.93, 12]], 'sc': [[-4.68, 55.49, 35], [-4.33, 55.74, 25]], 'tv': [[-8.52, 179.2, 40]], 'bb': [[13.19, -59.54, 18]], 'lc': [[13.91, -60.98, 22]], 'gd': [[12.12, -61.68, 18]], 'vc': [[13.25, -61.2, 20]], 'dm': [[15.41, -61.37, 22]], 'ag': [[17.06, -61.8, 18], [17.64, -61.8, 16]], 'st': [[0.19, 6.6, 28], [1.61, 7.42, 18]], 'mu': [[-20.25, 57.55, 32]], 'fm': [[6.92, 158.16, 20], [7.45, 151.85, 25], [9.51, 138.13, 20], [5.31, 162.98, 18]], 'ki': [[1.43, 173.0, 32], [1.87, -157.4, 32]], 'to': [[-21.14, -175.2, 25], [-18.65, -173.98, 25]], 'pw': [[7.51, 134.58, 25]], 'ws': [[-13.85, -171.75, 30], [-13.6, -172.4, 30]], 'sg': [[1.35, 103.85, 14]], 'mt': [[35.9, 14.45, 16], [36.05, 14.25, 12]], 'fi': [[60.15, 20.0, 40]], 'ph': [[20.45, 121.97, 35]], 'km': [[-12.32, 43.73, 25]], 'gr': [[36.42, 25.43, 18]], 'tl': [[-8.25, 125.58, 15]], 'ye': [[12.15, 53.05, 20]], 'bh': [[25.65, 50.78, 10]], 'th': [[7.74, 98.78, 15]], 'mr': [[20.2, -16.5, 35]], 'cv': [[14.92, -23.51, 25], [16.88, -24.99, 25]], 'bs': [[25.04, -77.35, 30]], 'bd': [[20.61306, 92.32667, 6]]}
def perp(p,a,b):
    if a==b: return math.hypot(p[0]-a[0],p[1]-a[1])
    t=max(0,min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2)))
    return math.hypot(p[0]-(a[0]+t*(b[0]-a[0])),p[1]-(a[1]+t*(b[1]-a[1])))
def dp(pts,eps):
    if len(pts)<=2: return pts
    keep=[False]*len(pts); keep[0]=keep[-1]=True; stack=[(0,len(pts)-1)]
    while stack:
        i,j=stack.pop()
        if j<=i+1: continue
        m=max(range(i+1,j),key=lambda k:perp(pts[k],pts[i],pts[j]))
        if perp(pts[m],pts[i],pts[j])>eps:
            keep[m]=True; stack.append((i,m)); stack.append((m,j))
    return [p for p,k in zip(pts,keep) if k]
def area(ring):
    return abs(sum(ring[i][0]*ring[i+1][1]-ring[i+1][0]*ring[i][1] for i in range(len(ring)-1))/2)
def postprocess(polys):
    """Merge il ring into ps (never emitted), add supplements, shrink huge
    polygons (25 km coastal fallback in app absorbs it), delta-encode."""
    polys=dict(polys)
    il=polys.pop("il",[])
    if il: polys["ps"]=polys.get("ps",[])+il
    for code,ring in SUPP.items():
        polys[code]=polys.get(code,[])+[ring]
    enc={}
    for code,rings in polys.items():
        total=sum(len(r) for r in rings)
        eps=0 if total<120 else 0.03 if total<500 else 0.055 if total<1500 else 0.09
        enc[code]=[]
        for r in rings:
            s=dp(r,eps) if eps else r
            s=[[round(x,2),round(y,2)] for x,y in s]
            s=[p for i,p in enumerate(s) if i==0 or p!=s[i-1]]
            if len(s)<4: continue
            if s[0]!=s[-1]: s.append(s[0])
            flat=[];px=py=0
            for i,(x,y) in enumerate(s):
                ix,iy=round(x*100),round(y*100)
                flat+=[ix,iy] if i==0 else [ix-px,iy-py]
                px,py=ix,iy
            enc[code].append(flat)
    return enc
def main():
    idx=json.load(open(os.path.join(ROOT,"data/index.json"),encoding="utf-8"))
    codes={c["code"] for c in idx["countries"]}|{c["code"] for c in idx["comingSoon"]}
    with urllib.request.urlopen(URL,timeout=60) as r:
        data=json.load(r)
    out={}
    for f in data["features"]:
        code=(f["properties"].get("ISO3166-1-Alpha-2") or "").lower()
        if code not in codes and code!="il": continue  # il ring merges into ps
        g=f["geometry"]; polys=[]
        coords=[g["coordinates"]] if g["type"]=="Polygon" else g["coordinates"] if g["type"]=="MultiPolygon" else []
        for poly in coords:
            ring=poly[0]; a=area(ring)
            if a<0.02: continue
            s=dp(ring,0.02 if a<20 else 0.06 if a<200 else 0.12)
            s=[[round(x,2),round(y,2)] for x,y in s]
            s=[p for i,p in enumerate(s) if i==0 or p!=s[i-1]]
            if len(s)>=4: polys.append(s)
        if polys: out[code]=polys
    result={"v":2,"source":"datasets/geo-countries (Natural Earth) simplified + hand supplements for missing islands/northern Cyprus/northern Somalia/Maldives/Palestine; rings=flat centidegree deltas; points=[[lat,lng,radiusKm]]; on-device only",
            "polys":postprocess(out),"points":{k:v for k,v in POINTS.items() if k in codes}}
    path=os.path.join(ROOT,"data/country-geo.json")
    with open(path,"w",encoding="utf-8") as fh:
        json.dump(result,fh,separators=(",",":")); fh.write("\n")
    have=set(result["polys"])|set(result["points"])
    print(len(result["polys"]),"polygons,",os.path.getsize(path),"bytes; missing:",sorted(codes-have))
if __name__=="__main__": main()
