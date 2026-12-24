import { GraphQLEnumType, GraphQLInt, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";

 export const UserGender = new GraphQLEnumType({
      name: "UserGender",
      values: {
        male: { value: "male" },
        female: { value: "female" }
      }
    });
    
  export const UserType = new GraphQLObjectType({
    name:"getUsers",
    fields:{
      _id:{type:new GraphQLNonNull(GraphQLString)},
      fName:{type:new GraphQLNonNull(GraphQLString)},
      age:{type:new GraphQLNonNull(GraphQLInt)},
      gender:{type:new GraphQLNonNull(GraphQLString)}
    }
  })
