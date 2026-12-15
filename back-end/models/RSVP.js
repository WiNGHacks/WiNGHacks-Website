const mongoose = require('mongoose')


const rsvpSchema = mongoose.Schema({
    userId: {
        type:String, 
        required: [true, "Please provide an UserId!"], 
        unique: [true, "User Id Exist"],
    },
    firstName: {
        type:String, 
    },
    lastName: {
        type:String, 
    },
    email: {
        type:String, 
    },
    mealPreference: {type:String},
    dietRestriction: {type:String},
    mlhAccept: {type:Boolean, required: [true, "Must Agree!"] },
    mlhShareData: {type:Boolean, required: [true, "Must Agree!"]},
    mlhSendEmail: {type:Boolean, },
    shirtSize: {type:String},
})

module.exports = mongoose.model('RSVP', rsvpSchema, 'rsvp')
