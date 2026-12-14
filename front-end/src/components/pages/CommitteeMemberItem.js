import React from 'react'

const CommitteeMemberItem = ({name, image, position, linkedIn}) =>{
    const alt_text = name + " profile picture";
    return(
        <div>
            <li>
                <figure>
                    <img src={image} alt = {alt_text}></img>
                    <figcaption>
                        <h3>{name}</h3>
                        <h4>{position}</h4>
                        <a className="site-action-link" href={linkedIn} target='_blank' rel="noreferrer noopener" >Connect</a>
                    </figcaption>
                </figure>
            </li>
        </div>
    )

}

export default CommitteeMemberItem