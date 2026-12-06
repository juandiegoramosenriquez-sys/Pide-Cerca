FROM eclipse-temurin:21-jdk AS construir
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -DskipTests dependency:go-offline
COPY src src
RUN ./mvnw -q -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=construir /app/target/*.jar app.jar
ENV SPRING_PROFILES_ACTIVE=prod JAVA_TOOL_OPTIONS="-Xmx384m"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
