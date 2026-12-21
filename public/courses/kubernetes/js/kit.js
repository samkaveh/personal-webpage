/* The Harbour (c) 2026 Sam Kaveh */
(function(r){"use strict";const{World:o}=r,t={},p=(e,a)=>a.split(`
`).map(n=>n&&" ".repeat(e)+n).join(`
`);t.deploy=(e,a,n={})=>`apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${e}
spec:
  replicas: ${n.n??3}
  selector:
    matchLabels:
      app: ${e}
  template:
    metadata:
      labels:
        app: ${n.label||e}
    spec:
      containers:
        - name: ${e}
          image: ${a}
${n.port?`          ports:
            - containerPort: ${n.port}
`:""}${n.cpu?`          resources:
            requests:
              cpu: ${n.cpu}
              memory: ${n.mem||"128Mi"}
${n.limit?`            limits:
              memory: ${n.limit}
`:""}`:""}${n.probe?`          readinessProbe:
            httpGet:
              path: /
              port: ${n.probe}
`:""}${n.extra?p(10,n.extra.trim())+`
`:""}`,t.service=(e,a,n={})=>`apiVersion: v1
kind: Service
metadata:
  name: ${e}
spec:
  selector:
    app: ${n.app||e}
  ports:
    - port: 80
      targetPort: ${a}
`,t.app=(e,a,n={})=>`apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: ${e}
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://git.example.com/shop/deploy.git
    targetRevision: main
    path: ${a}
${n.values?`    helm:
      valueFiles:
${n.values.map(s=>`        - ${s}
`).join("")}`:""}  destination:
    server: https://kubernetes.default.svc
    namespace: ${n.ns||"default"}
${n.auto?`  syncPolicy:
    automated:
      prune: ${!!n.prune}
      selfHeal: ${!!n.heal}
${n.ns?`    syncOptions:
      - CreateNamespace=true
`:""}`:n.ns?`  syncPolicy:
    syncOptions:
      - CreateNamespace=true
`:""}`,t.tf=(e={})=>`resource "google_compute_network" "main" {
  name = "harbour"
}

resource "google_container_cluster" "shop" {
  name                     = "shop"
  location                 = "europe-west1"
  network                  = google_compute_network.main.id
  remove_default_node_pool = true
  initial_node_count       = 1
  deletion_protection      = ${!!e.protect}
}

resource "google_container_node_pool" "main" {
  name       = "node"
  cluster    = google_container_cluster.shop.id
  node_count = ${e.n||3}

  node_config {
    machine_type = "e2-standard-2"
  }
}
`,t.chart=(e={})=>({"shop/Chart.yaml":`apiVersion: v2
name: shop
version: 0.1.0
appVersion: "1.0"
`,"shop/values.yaml":`replicas: 2
image:
  tag: "1.0"
${e.values||""}`,"shop/templates/web.yaml":`apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}
spec:
  replicas: {{ .Values.replicas }}
  selector:
    matchLabels:
      app: {{ .Release.Name }}
  template:
    metadata:
      labels:
        app: {{ .Release.Name }}
    spec:
      containers:
        - name: web
          image: "shop/web:{{ .Values.image.tag }}"
          readinessProbe:
            httpGet:
              path: /
              port: 8080
`,"shop/templates/service.yaml":`apiVersion: v1
kind: Service
metadata:
  name: {{ .Release.Name }}
spec:
  selector:
    app: {{ .Release.Name }}
  ports:
    - port: 80
      targetPort: 8080
`}),o.make=(e={})=>{typeof e=="function"&&(e=e());const a=new o(e.seed||7);return e.empty||a.makeCluster({nodes:e.nodes??3,pools:e.pools||[],more:e.more||{}}),e.docker&&a.installDocker(),e.istio&&a.installIstio(),e.keda&&(a.keda=!0),Object.assign(a.files,JSON.parse(JSON.stringify(e.files||{}))),e.argo&&a.installArgo(),e.repo&&a.repo(typeof e.repo=="string"?e.repo:"First version"),a.script(e.setup),e.setup&&a.run(e.settle??8),Object.assign(a.load,e.load||{}),Object.assign(a.queue,e.queue||{}),Object.assign(a.inflow,e.inflow||{}),e.traffic&&(a.traffic={url:e.traffic,every:e.every||.4}),a.term.length=0,a.hist.length=0,a.served=a.lost=0,a},t.pods=(e,a,n)=>e.list("Pod",n||"default").filter(s=>!s._end&&(s.metadata.labels||{}).app===a),r.Kit=t})(globalThis);
