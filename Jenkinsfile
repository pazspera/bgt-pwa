// Build de la imagen ghcr.io/pinic0/bgt-auth:<VERSION> (frontend con login OIDC).
// Job de Jenkins "bgt-auth - build new image": Pipeline script from SCM (este repo, rama main, script path Jenkinsfile).
// El checkout lo hace el job. Corre en jenkins-1 (label docker-agent).
//
// Los VITE_* de build (VITE_API_BASE_URL, VITE_MOCK_API) salen de la credencial de Jenkins 'bgt-auth-env' (archivo
// .env) y se pasan como build args; el log muestra solo los nombres. Las VITE_OIDC_* NO van ahí: son del entorno del
// contenedor (config.js en runtime) y el Dockerfile ya no las acepta como ARG.
// Para publicar una versión: subir VERSION (X.Y.Z) en un PR y mergearlo. El job corre solo (pollSCM), publica la imagen
// y dispara local-dev-stack/docker-dev-bump, que la despliega en docker-dev. Un merge que no sube VERSION no publica nada
// (NOT_BUILT). Si un build falla por otra cosa (red, registry), no se reintenta solo: correr el job a mano.
def VERSION = ''
def envVars = [:]

pipeline {
    agent { label 'docker-agent' }
    options {
        buildDiscarder(logRotator(numToKeepStr: '10', daysToKeepStr: '30'))
        disableConcurrentBuilds()
        durabilityHint('PERFORMANCE_OPTIMIZED')
        timeout(time: 20, unit: 'MINUTES')
    }
    // Cada ~2 min mira main y, si hay commits nuevos, corre. Jenkins lo registra recién después de una corrida del job.
    triggers { pollSCM('H/2 * * * *') }
    environment {
        REGISTRY = "ghcr.io"
        IMAGE    = "pinic0/bgt-auth"
    }
    stages {
        stage('Read VERSION') {
            steps {
                script {
                    VERSION = readFile('VERSION').trim()
                    // Solo X.Y.Z: el valor viene del repo de la app y se usa en comandos de shell.
                    if (!(VERSION ==~ /\d+\.\d+\.\d+/)) {
                        error("VERSION inválido: '${VERSION}' (se espera X.Y.Z)")
                    }
                    env.VERSION = VERSION   // para los sh con comillas simples
                    echo "📦 Building version: ${VERSION}"
                }
            }
        }
        stage('Tag nuevo') {
            // Tags inmutables: si REGISTRY/IMAGE:VERSION ya existe en ghcr, no se pisa. Corrido a mano, el build falla; si lo
            // disparó un merge que no subió VERSION, no hay nada que publicar y termina en NOT_BUILT.
            // Ante cualquier error que no sea "no existe" (auth, red), también falla: nunca se asume que está libre.
            steps {
                script {
                    def estado = 1
                    withCredentials([usernamePassword(credentialsId: 'ghcr-login', usernameVariable: 'GHCR_USER', passwordVariable: 'GHCR_PASS')]) {
                        estado = sh(returnStatus: true, script: '''#!/bin/bash
                            set -euo pipefail
                            DOCKER_CONFIG=$(mktemp -d -p "${XDG_RUNTIME_DIR:-/dev/shm}" ghcr.XXXXXX); export DOCKER_CONFIG
                            trap 'rm -rf "$DOCKER_CONFIG"' EXIT
                            printf '%s' "$GHCR_PASS" | docker login "$REGISTRY" -u "$GHCR_USER" --password-stdin >"$DOCKER_CONFIG/login.log" 2>&1 \
                              || { cat "$DOCKER_CONFIG/login.log"; exit 1; }
                            if out=$(docker manifest inspect "$REGISTRY/$IMAGE:$VERSION" 2>&1); then
                              echo "$REGISTRY/$IMAGE:$VERSION ya está publicado."
                              exit 3   # único código que significa "ya publicado"
                            fi
                            case "$out" in
                              *"no such manifest"*|*"manifest unknown"*|*"not found"*) echo "OK: $IMAGE:$VERSION no existe en $REGISTRY" ;;
                              *) echo "ERROR consultando el registry:"; echo "$out"; exit 1 ;;
                            esac
                        ''')
                    }
                    if (estado == 3) {
                        if (currentBuild.getBuildCauses('hudson.triggers.SCMTrigger$SCMTriggerCause')) {
                            currentBuild.result = 'NOT_BUILT'   // error() corta el pipeline sin cambiar este resultado
                            error("Nada que publicar: ${VERSION} ya está en ghcr y el merge no subió VERSION.")
                        }
                        error("${VERSION} ya está publicado. Subí VERSION en el repo de la app.")
                    }
                    if (estado != 0) { error("No se pudo comprobar si ${VERSION} ya está publicado (ver el log de arriba).") }
                }
            }
        }

        stage('Read .env') {
            steps {
                withCredentials([file(credentialsId: 'bgt-auth-env', variable: 'ENV_FILE')]) {
                    script {
                        def envContent = readFile("${ENV_FILE}").trim()
                        envContent.split('\n').each { line ->
                            if (line && !line.startsWith('#')) {
                                def parts = line.split('=', 2)
                                if (parts.length == 2) {
                                    def key   = parts[0].trim()
                                    def value = parts[1].trim().replaceAll(/^['"]|['"]$/, '')
                                    envVars[key] = value
                                    echo "  ${key}=***"
                                }
                            }
                        }
                    }
                }
            }
        }

        stage('Check Docker') {
            steps {
                sh 'docker --version'
                sh 'docker info'
            }
        }

        stage('Pull base images') {
            steps {
                retry(3) {
                    timeout(time: 2, unit: 'MINUTES') {
                        sh '''
                            docker pull node:20-alpine
                            docker pull nginx:alpine
                        '''
                    }
                }
            }
        }

        stage('Build') {
            steps {
                script {
                    echo "📦 Versión: ${VERSION}"

                    def fullImage = "${REGISTRY}/${IMAGE}"

                    // Los valores van por entorno y en el comando solo el nombre (--build-arg VITE_X): así no
                    // aparecen en el log (sh corre con -x) ni se interpretan como shell.
                    def viteKeys = envVars.keySet().findAll { it.startsWith('VITE_') } as List
                    def badKeys = viteKeys.findAll { !(it ==~ /VITE_[A-Za-z0-9_]+/) }
                    if (badKeys) { error("Nombres inválidos en bgt-auth-env: ${badKeys}") }
                    echo "🔧 Build args: ${viteKeys.join(', ')}"
                    def buildArgs = viteKeys.collect { "--build-arg ${it}" }.join(' ')

                    withEnv(viteKeys.collect { "${it}=${envVars[it]}" }) {
                        sh """
                            docker buildx build \\
                                --no-cache \\
                                --load \\
                                --network=host \\
                                -f Dockerfile \\
                                --label org.opencontainers.image.source=https://github.com/pazspera/bgt-pwa \\
                                --label org.opencontainers.image.version=${VERSION} \\
                                --label org.opencontainers.image.revision=${env.GIT_COMMIT} \\
                                -t ${fullImage}:${VERSION} \\
                                ${buildArgs} \\
                                .
                        """
                    }
                }
            }
        }

        stage('Push') {
            // Login efímero (DOCKER_CONFIG en tmpfs, token por stdin); nada queda en ~/.docker del agente.
            steps {
                withCredentials([usernamePassword(credentialsId: 'ghcr-login', usernameVariable: 'GHCR_USER', passwordVariable: 'GHCR_PASS')]) {
                    sh '''#!/bin/bash
                        set -euo pipefail
                        DOCKER_CONFIG=$(mktemp -d -p "${XDG_RUNTIME_DIR:-/dev/shm}" ghcr.XXXXXX); export DOCKER_CONFIG
                        trap 'rm -rf "$DOCKER_CONFIG"' EXIT
                        printf '%s' "$GHCR_PASS" | docker login "$REGISTRY" -u "$GHCR_USER" --password-stdin >"$DOCKER_CONFIG/login.log" 2>&1 \
                          || { cat "$DOCKER_CONFIG/login.log"; exit 1; }
                        docker push "$REGISTRY/$IMAGE:$VERSION"
                    '''
                }
            }
        }

        stage('Proponer deploy') {
            // Etapa 2 del CD: el job de local-dev-stack abre y mergea solo el PR que cambia APP_TAG en docker-dev, y
            // dispara el deploy. Si el disparo falla, la imagen ya está publicada: build UNSTABLE, no FAILURE.
            steps {
                catchError(buildResult: 'UNSTABLE', stageResult: 'UNSTABLE') {
                    build job: '/local-dev-stack/docker-dev-bump', wait: false, parameters: [
                        string(name: 'SERVICE', value: 'bgt-auth'),
                        string(name: 'TAG', value: env.VERSION),
                    ]
                }
            }
        }
        stage('Cleanup') {
            steps {
                script {
                    def fullImage = "${REGISTRY}/${IMAGE}"
                    sh "docker rmi ${fullImage}:${VERSION} || true"
                }
            }
        }
    }

    post {
        success {
            echo "✅ Imagen ${REGISTRY}/${IMAGE}:${VERSION} publicada correctamente en GHCR."
        }
        failure {
            echo "❌ El pipeline falló. Revisá los logs de arriba."
        }
    }
}
