# Imagem da API para o Render (contexto de build: pasta backend/).

FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY src src
RUN ./mvnw -q -B -DskipTests package && cp target/escala-louvor-*.jar app.jar

FROM eclipse-temurin:17-jre
WORKDIR /app
# Nunca roda como root.
RUN useradd --system --uid 10001 escala
COPY --from=build /app/app.jar app.jar
USER escala
ENV SPRING_PROFILES_ACTIVE=prod
# Plano grátis do Render: 512 MB. Heap limitado e GC simples para caber com folga.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
