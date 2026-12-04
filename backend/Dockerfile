FROM maven:3.10.0-eclipse-temurin-21 AS build
WORKDIR /app

COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

FROM  eclipse-temurin:21-jre
WORKDIR /app

COPY --from=build /app/target/backend-*.jar app.jar
ENTRYPOINT ["java", "-jar", "app.jar"]