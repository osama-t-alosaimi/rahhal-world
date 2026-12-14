#!/usr/bin/env python3
"""Build data/country-geo.json: simplified country polygons for on-device
visitor-country detection (no external service, location never leaves device).
Source: datasets/geo-countries GeoJSON (Natural Earth based).
Polygons simplified with Douglas-Peucker, adaptive tolerance for small states.
Micro-states missing/small in source get a capital point + radius fallback.
"""
import json, math, os, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson"
MICRO = {  # code: [lat, lng, radiusKm] capital fallback
 "kn":[17.3,-62.72,25],"li":[47.14,9.52,18],"mc":[43.74,7.42,6],
 "mh":[7.12,171.27,60],"mv":[4.18,73.51,80],"nr":[-0.52,166.93,12],
 "sc":[-4.68,55.49,40],"sm":[43.94,12.46,10],"tv":[-8.52,179.2,40],
 "va":[41.9,12.45,3],"bh":[26.23,50.59,30],"ps":[31.9,35.2,55]}
def perp(p,a,b):
    if a==b: return math.hypot(p[0]-a[0],p[1]-a[1])
    t=max(0,min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2)))
    return math.hypot(p[0]-(a[0]+t*(b[0]-a[0])),p[1]-(a[1]+t*(b[1]-a[1])))
def dp(pts,eps):
    if len(pts)<=2: return pts
    m=max(range(1,len(pts)-1),key=lambda i:perp(pts[i],pts[0],pts[-1]))
    if perp(pts[m],pts[0],pts[-1])<=eps: return [pts[0],pts[-1]]
    return dp(pts[:m+1],eps)[:-1]+dp(pts[m:],eps)
def area(ring):
    return abs(sum(ring[i][0]*ring[i+1][1]-ring[i+1][0]*ring[i][1] for i in range(len(ring)-1))/2)
def main():
    idx=json.load(open(os.path.join(ROOT,"data/index.json"),encoding="utf-8"))
    codes={c["code"] for c in idx["countries"]}|{c["code"] for c in idx["comingSoon"]}
    with urllib.request.urlopen(URL,timeout=60) as r:
        data=json.load(r)
    out={}
    for f in data["features"]:
        code=(f["properties"].get("ISO3166-1-Alpha-2") or "").lower()
        if code not in codes: continue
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
    result={"source":"datasets/geo-countries (Natural Earth), simplified on-device polygons",
            "polys":out,"points":{k:v for k,v in MICRO.items() if k in codes}}
    path=os.path.join(ROOT,"data/country-geo.json")
    with open(path,"w",encoding="utf-8") as fh:
        json.dump(result,fh,separators=(",",":")); fh.write("\n")
    print(len(out),"polygons,",os.path.getsize(path),"bytes; missing:",sorted(codes-set(out)))
if __name__=="__main__": main()
